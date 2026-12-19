/**
 * Listening Lab: graded recordings with six kinds of listening tasks.
 *
 * - The transcript stays on the server until the learner asks for subtitles or the transcript.
 *   From that moment on, answers to that listening still get full feedback but no longer update
 *   the learner model: reading along is a different skill from understanding by ear.
 * - Only the FIRST answer to each task counts (as in the Reading Studio).
 * - Every play is recorded, with the slowest playback rate used, so progress shows how much help
 *   a result needed, and the next suggestion adapts speed and level to recent results.
 */
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr } from "@/server/db/schema";
import { cefrIndex } from "@/content/cefr";
import type { CompiledListening } from "@/content/compile";
import { LISTENING_TASKS } from "@/content/types";
import { describeAnswer, evaluate, type EvaluationResult } from "@/server/engine/evaluate";
import { decodeAnswer, toPublic, type PublicExercise } from "@/server/engine/public-view";
import { syncCourseLevel } from "./level";
import { trackWords } from "./word-tracking";
import { addActivity, recordError, updateSkill, recordEvidence, EVIDENCE_WEIGHT } from "./learner-model";
import { getEnrollment, getLanguage, LearningError } from "./learning";
import { readingFit, type ReadingFit } from "./reading";
import { KIND_ADVICE, KIND_LABEL, type ListeningKind } from "@/lib/listening-labels";

type User = typeof s.users.$inferSelect;
export type { ListeningKind };

export const XP_LISTENING = { perCorrect: 6 };
/** Playback rates offered by the player (1 = the speed the audio was recorded at). */
export const PLAYBACK_RATES = [0.75, 0.85, 1, 1.15, 1.25] as const;

export const listeningFit = (level: Cefr, learner: Cefr | null): ReadingFit => readingFit(level, learner);

const taskSeed = (userId: string, taskId: string) => `${userId}:${taskId}`;
const loc = (t: { it: string } & Record<string, string>, nl: string) => t[nl] ?? t.it;

async function context(db: DB, user: User, listeningId: string) {
  const listening = await db.query.listenings.findFirst({ where: eq(s.listenings.id, listeningId) });
  if (!listening) throw new LearningError("not_found", "Ascolto non trovato.");
  const [lang, enrollment] = await Promise.all([getLanguage(db, listening.languageCode), getEnrollment(db, user.id, listening.languageCode)]);
  if (!lang || !enrollment) throw new LearningError("forbidden", "Iscriviti a questa lingua per usare i suoi ascolti.");
  return { listening, lang, enrollment };
}

async function progressOf(db: DB, userId: string, listeningId: string) {
  return db.query.listeningProgress.findFirst({ where: and(eq(s.listeningProgress.userId, userId), eq(s.listeningProgress.listeningId, listeningId)) });
}

/** First and latest score of each task (listening answers are stored in exercise_attempts). */
async function answersOf(db: DB, userId: string, taskIds: string[]) {
  const out = new Map<string, { first: number; last: number; count: number }>();
  if (taskIds.length === 0) return out;
  const rows = await db
    .select({ id: s.exerciseAttempts.exerciseId, score: s.exerciseAttempts.score })
    .from(s.exerciseAttempts)
    .where(and(eq(s.exerciseAttempts.userId, userId), inArray(s.exerciseAttempts.exerciseId, taskIds)))
    .orderBy(asc(s.exerciseAttempts.createdAt));
  for (const r of rows) {
    const prev = out.get(r.id);
    out.set(r.id, { first: prev?.first ?? r.score, last: r.score, count: (prev?.count ?? 0) + 1 });
  }
  return out;
}

/* ───────────── list and adaptive suggestion ───────────── */

export async function listListenings(db: DB, user: User, languageCode: string) {
  const enrollment = await getEnrollment(db, user.id, languageCode);
  const rows = await db
    .select({
      id: s.listenings.id,
      cefr: s.listenings.cefr,
      title: s.listenings.title,
      subtitle: s.listenings.subtitle,
      genre: s.listenings.genre,
      pace: s.listenings.pace,
      speakers: s.listenings.speakers,
      tasks: s.listenings.tasks,
      media: s.listenings.media,
      source: s.listenings.source,
      firstScore: s.listeningProgress.firstScore,
      bestScore: s.listeningProgress.bestScore,
      unaided: s.listeningProgress.unaided,
      plays: s.listeningProgress.plays,
      completedAt: s.listeningProgress.completedAt,
    })
    .from(s.listenings)
    .leftJoin(s.listeningProgress, and(eq(s.listeningProgress.listeningId, s.listenings.id), eq(s.listeningProgress.userId, user.id)))
    .where(eq(s.listenings.languageCode, languageCode))
    .orderBy(asc(s.listenings.position));
  const level = enrollment?.estimatedLevel ?? null;
  const nl = user.nativeLanguage;
  const listenings = rows.map((r) => ({
    id: r.id,
    cefr: r.cefr,
    title: r.title,
    subtitle: loc(r.subtitle, nl),
    genre: r.genre,
    pace: r.pace,
    durationMs: r.media.durationMs,
    accents: [...new Set(r.speakers.map((sp) => sp.accent))],
    speakers: r.speakers.length,
    kinds: [...new Set(r.tasks.map((t) => t.kind))],
    authentic: r.source.kind !== "original",
    fit: listeningFit(r.cefr, level),
    done: r.completedAt !== null,
    firstScore: r.firstScore,
    bestScore: r.bestScore,
    unaided: r.unaided,
    plays: r.plays ?? 0,
  }));
  return { level, listenings, suggestion: suggestNext(listenings, level) };
}

export interface ListeningSuggestion {
  id: string;
  title: string;
  cefr: Cefr;
  /** Playback rate to start with. */
  rate: number;
  reason: string;
}

/**
 * Picks what to listen to next from recent results:
 * - after a weak first round (< 60 %), or one that needed the transcript, it stays at that level
 *   (or below) and suggests starting at a slower rate;
 * - after strong, unaided rounds it moves to the next new listening at or just above the learner's level.
 */
export function suggestNext(
  items: { id: string; title: string; cefr: Cefr; fit: ReadingFit; done: boolean; firstScore: number | null; unaided: boolean | null }[],
  level: Cefr | null,
): ListeningSuggestion | null {
  const done = items.filter((x) => x.done);
  const recent = done.slice(-3);
  const struggling = recent.some((x) => (x.firstScore ?? 0) < 0.6 || x.unaided === false);
  const fresh = items.filter((x) => !x.done);
  if (fresh.length === 0) return null;
  if (struggling) {
    const ceiling = Math.max(...recent.map((x) => cefrIndex(x.cefr)));
    const pick = fresh.find((x) => cefrIndex(x.cefr) <= ceiling) ?? fresh[0]!;
    return {
      id: pick.id,
      title: pick.title,
      cefr: pick.cefr,
      rate: 0.85,
      reason: "Negli ultimi ascolti la prima risposta è stata incerta o è servita la trascrizione: consolida a questo livello, partendo a velocità ridotta e passando a velocità normale al secondo ascolto.",
    };
  }
  const pick = fresh.find((x) => x.fit === "recommended") ?? fresh.find((x) => x.fit === "challenging") ?? fresh[0]!;
  const strong = recent.length > 0 && recent.every((x) => (x.firstScore ?? 0) >= 0.85 && x.unaided);
  return {
    id: pick.id,
    title: pick.title,
    cefr: pick.cefr,
    rate: 1,
    reason: strong
      ? "Gli ultimi ascolti sono andati bene senza aiuti: prosegui con un ascolto nuovo al tuo livello o appena sopra."
      : level
        ? `Un ascolto nuovo adatto al tuo livello stimato (${level}).`
        : "Inizia da un ascolto breve: il livello verrà calibrato sui risultati.",
  };
}

/* ───────────── one listening ───────────── */

export async function getListening(db: DB, user: User, listeningId: string) {
  const { listening: l, lang, enrollment } = await context(db, user, listeningId);
  const nl = user.nativeLanguage;
  const ids = l.glossary.map((g) => g.vocabId);
  const items = ids.length ? await db.select().from(s.vocabItems).where(inArray(s.vocabItems.id, ids)) : [];
  const saved = ids.length
    ? new Set((await db.select({ id: s.srsCards.vocabItemId }).from(s.srsCards).where(and(eq(s.srsCards.userId, user.id), inArray(s.srsCards.vocabItemId, ids)))).map((r) => r.id))
    : new Set<string>();
  const answered = await answersOf(db, user.id, l.tasks.map((t) => t.id));
  const progress = await progressOf(db, user.id, l.id);

  return {
    listening: {
      id: l.id,
      languageCode: l.languageCode,
      cefr: l.cefr,
      title: l.title,
      subtitle: loc(l.subtitle, nl),
      genre: l.genre,
      source: l.source,
      situation: loc(l.situation, nl),
      objectives: { comprehension: l.objectives.comprehension.map((o) => loc(o, nl)), language: l.objectives.language.map((o) => loc(o, nl)) },
      pace: l.pace,
      speakers: l.speakers.map((sp) => ({ id: sp.id, name: sp.name, role: sp.role ? loc(sp.role, nl) : null, accent: sp.accent, gender: sp.gender, credit: sp.credit })),
      wordCount: l.wordCount,
    },
    /** Audio file and the time span and speaker of every line: no text until the learner asks. */
    media: { file: l.media.file, durationMs: l.media.durationMs, segments: l.media.lines.map(([start, end], i) => ({ start, end, speaker: l.lines[i]!.speaker })), engine: l.media.engine, check: l.media.check ? { engine: l.media.check.engine, wer: l.media.check.wer } : null },
    glossary: l.glossary.flatMap((g) => {
      const v = items.find((x) => x.id === g.vocabId);
      return v ? [{ vocabId: v.id, term: v.term, reading: v.reading, translation: v.translation[nl] ?? v.translation.it ?? "", partOfSpeech: v.partOfSpeech, gender: v.gender, ipa: v.ipa, saved: saved.has(v.id) }] : [];
    }),
    tasks: l.tasks.map((t) => ({ id: t.id, kind: t.kind, view: publicTask(l, t, user.id, nl), answered: answered.has(t.id) })),
    progress: progress
      ? { plays: progress.plays, minRate: progress.minRate, transcriptRevealed: progress.transcriptAt !== null, firstScore: progress.firstScore, bestScore: progress.bestScore, unaided: progress.unaided, attempts: progress.attempts }
      : { plays: 0, minRate: 1, transcriptRevealed: false, firstScore: null, bestScore: null, unaided: null, attempts: 0 },
    fit: listeningFit(l.cefr, enrollment.estimatedLevel),
    rates: PLAYBACK_RATES,
    language: { code: lang.code, locale: lang.config.speech.locale, keyboard: lang.config.orthography.keyboard },
  };
}

/** Client view of a task: for dictations the text is replaced by the stretch of audio to transcribe. */
function publicTask(l: typeof s.listenings.$inferSelect, t: CompiledListening["tasks"][number], userId: string, nl: string): PublicExercise {
  const view = toPublic(t.payload, taskSeed(userId, t.id), nl);
  if (view.type === "dictation" && t.line !== null) {
    const [start, end] = l.media.lines[t.line]!;
    return { ...view, audio: "", clip: { src: l.media.file, start, end } };
  }
  return view;
}

/** Records one play of the recording (or of a line) and the playback rate used. */
export async function recordPlay(db: DB, user: User, listeningId: string, rate: number) {
  const { listening } = await context(db, user, listeningId);
  const r = Math.min(2, Math.max(0.5, rate));
  await db
    .insert(s.listeningProgress)
    .values({ userId: user.id, listeningId, languageCode: listening.languageCode, plays: 1, minRate: r })
    .onConflictDoUpdate({
      target: [s.listeningProgress.userId, s.listeningProgress.listeningId],
      set: { plays: sql`${s.listeningProgress.plays} + 1`, minRate: sql`least(${s.listeningProgress.minRate}, ${r})`, updatedAt: new Date() },
    });
  return { ok: true };
}

/**
 * Reveals the transcript (used for both subtitles and the full transcript, with translations).
 * The first reveal is recorded: answers given from then on are not counted as unaided listening.
 */
export async function revealTranscript(db: DB, user: User, listeningId: string) {
  const { listening: l } = await context(db, user, listeningId);
  await db
    .insert(s.listeningProgress)
    .values({ userId: user.id, listeningId, languageCode: l.languageCode, transcriptAt: new Date() })
    .onConflictDoUpdate({
      target: [s.listeningProgress.userId, s.listeningProgress.listeningId],
      set: { transcriptAt: sql`coalesce(${s.listeningProgress.transcriptAt}, now())`, updatedAt: new Date() },
    });
  const nl = user.nativeLanguage;
  return {
    lines: l.lines.map((x, i) => ({ speaker: x.speaker, text: x.text, translation: loc(x.translation, nl), start: l.media.lines[i]![0], end: l.media.lines[i]![1] })),
  };
}

/* ───────────── answers ───────────── */

export interface ListeningCheckResult extends EvaluationResult {
  firstTry: boolean;
  /** The answer counts for the learner model (first try, given before seeing the transcript). */
  counted: boolean;
  xp: number;
  completion: { firstScore: number; bestScore: number; unaided: boolean; byKind: Partial<Record<ListeningKind, number>> } | null;
}

export async function checkListeningAnswer(
  db: DB,
  user: User,
  input: { listeningId: string; taskId: string; answer: unknown; responseMs?: number },
): Promise<ListeningCheckResult> {
  const { listening: l, lang } = await context(db, user, input.listeningId);
  const task = l.tasks.find((t) => t.id === input.taskId);
  if (!task) throw new LearningError("invalid", "Attività non appartenente a questo ascolto.");
  const ctx = {
    nativeLanguage: user.nativeLanguage,
    usesSpaces: lang.config.script.usesSpaces,
    diacritics: lang.config.orthography.diacritics,
    extraIgnoredChars: lang.config.orthography.extraIgnoredChars,
    skill: "listening" as const,
  };
  let result: EvaluationResult;
  let decoded: unknown;
  try {
    decoded = decodeAnswer(task.payload, taskSeed(user.id, task.id), input.answer);
    result = evaluate(task.payload, decoded, ctx);
  } catch {
    throw new LearningError("invalid", "Formato della risposta non valido.");
  }

  const previous = await answersOf(db, user.id, [task.id]);
  const firstTry = !previous.has(task.id);
  const progress = await progressOf(db, user.id, l.id);
  const assisted = progress?.transcriptAt != null;
  const counted = firstTry && !assisted;
  const xp = counted && result.verdict === "correct" ? XP_LISTENING.perCorrect : 0;

  const out = await db.transaction(async (tx) => {
    await tx.insert(s.exerciseAttempts).values({
      userId: user.id,
      lessonAttemptId: null,
      exerciseId: task.id,
      languageCode: l.languageCode,
      skill: "listening",
      answer: input.answer as object,
      verdict: result.verdict,
      score: result.score,
      errorType: result.errorType,
      topics: task.topics,
      responseMs: input.responseMs ?? null,
      firstTry,
    });
    if (counted) {
      await updateSkill(tx, user.id, l.languageCode, "listening", result.score);
      await recordEvidence(tx, user.id, l.languageCode, { skill: "listening", cefr: l.cefr, score: result.score, weight: EVIDENCE_WEIGHT.question, source: "listening", refId: task.id });
      if (result.errorType) await recordError(tx, user.id, l.languageCode, result.errorType, task.topics, { given: describeAnswer(task.payload, decoded, ctx), expected: result.expected });
      await addActivity(tx, user.id, user.timezone, { xp, exercises: 1, correct: result.verdict === "correct" ? 1 : 0 });
    }

    const all = await answersOf(tx as unknown as DB, user.id, l.tasks.map((t) => t.id));
    let completion: ListeningCheckResult["completion"] = null;
    if (all.size === l.tasks.length) {
      const vals = [...all.values()];
      const firstScore = vals.reduce((a, v) => a + v.first, 0) / vals.length;
      const lastScore = vals.reduce((a, v) => a + v.last, 0) / vals.length;
      const attempts = Math.max(...vals.map((v) => v.count));
      const byKind: Partial<Record<ListeningKind, number[]>> = {};
      for (const t of l.tasks) (byKind[t.kind] ??= []).push(all.get(t.id)!.first);
      const before = await tx.query.listeningProgress.findFirst({ where: and(eq(s.listeningProgress.userId, user.id), eq(s.listeningProgress.listeningId, l.id)) });
      // First completion: the deck words heard in the recording count as an exposure.
      if (!before?.completedAt) await trackWords(tx, user.id, l.languageCode, "exposure", l.lines.map((x) => x.text));
      const [row] = await tx
        .insert(s.listeningProgress)
        .values({ userId: user.id, listeningId: l.id, languageCode: l.languageCode, attempts, firstScore, bestScore: lastScore, unaided: !assisted, completedAt: new Date() })
        .onConflictDoUpdate({
          target: [s.listeningProgress.userId, s.listeningProgress.listeningId],
          set: {
            attempts,
            // The first complete round is fixed once recorded; later rounds can only raise the best score.
            firstScore: sql`coalesce(${s.listeningProgress.firstScore}, ${firstScore})`,
            unaided: sql`coalesce(${s.listeningProgress.unaided}, ${!assisted})`,
            completedAt: sql`coalesce(${s.listeningProgress.completedAt}, now())`,
            bestScore: sql`greatest(coalesce(${s.listeningProgress.bestScore}, 0), ${lastScore})`,
            updatedAt: new Date(),
          },
        })
        .returning();
      completion = {
        firstScore: row!.firstScore!,
        bestScore: row!.bestScore!,
        unaided: row!.unaided!,
        byKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])),
      };
    }
    return { ...result, firstTry, counted, xp, completion };
  });
  if (out.completion) await syncCourseLevel(db, user.id, l.languageCode);
  return out;
}

/* ───────────── analysis across listenings ───────────── */

export async function listeningAnalysis(db: DB, user: User, languageCode: string) {
  const ls = await db.select({ id: s.listenings.id, cefr: s.listenings.cefr, tasks: s.listenings.tasks }).from(s.listenings).where(eq(s.listenings.languageCode, languageCode));
  const kindOf = new Map(ls.flatMap((l) => l.tasks.map((t) => [t.id, t.kind] as const)));
  const ids = [...kindOf.keys()];
  if (ids.length === 0) return { byKind: [], dictationErrors: {}, weakest: null, answered: 0 };
  const rows = await db
    .select({ id: s.exerciseAttempts.exerciseId, score: s.exerciseAttempts.score, errorType: s.exerciseAttempts.errorType })
    .from(s.exerciseAttempts)
    .where(and(eq(s.exerciseAttempts.userId, user.id), eq(s.exerciseAttempts.firstTry, true), inArray(s.exerciseAttempts.exerciseId, ids)));
  const agg = new Map<ListeningKind, { n: number; sum: number }>();
  const dictationErrors: Record<string, number> = {};
  for (const r of rows) {
    const kind = kindOf.get(r.id)!;
    const a = agg.get(kind) ?? { n: 0, sum: 0 };
    a.n++;
    a.sum += r.score;
    agg.set(kind, a);
    if (kind === "dictation" && r.errorType) dictationErrors[r.errorType] = (dictationErrors[r.errorType] ?? 0) + 1;
  }
  const byKind = LISTENING_TASKS.map((k) => ({ kind: k, label: KIND_LABEL[k], answered: agg.get(k)?.n ?? 0, score: agg.get(k) ? agg.get(k)!.sum / agg.get(k)!.n : null }));
  // The weakest kind needs at least 3 answers to be called a pattern.
  const candidates = byKind.filter((k) => k.answered >= 3 && k.score !== null && k.score < 0.75).sort((a, b) => a.score! - b.score!);
  const weakest = candidates[0] ? { kind: candidates[0].kind, label: candidates[0].label, score: candidates[0].score!, advice: KIND_ADVICE[candidates[0].kind] } : null;
  return { byKind, dictationErrors, weakest, answered: rows.length };
}
