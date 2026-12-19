/**
 * Reading Studio: graded texts with assisted reading.
 *
 * - The list is calibrated on the learner's estimated level ("i+1"): texts at or one level
 *   above it are recommended, easier ones are marked as such, harder ones as challenging.
 * - Every glossed word can be added to spaced repetition (one card per word, never duplicated).
 * - Comprehension questions are graded on the server like lesson exercises. Only the FIRST
 *   answer to each question updates the learner model, so re-reading after the correction
 *   does not inflate the profile.
 */
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr } from "@/server/db/schema";

type User = typeof s.users.$inferSelect;
import { cefrIndex } from "@/content/cefr";
import { describeAnswer, evaluate, type EvaluationResult } from "@/server/engine/evaluate";
import { decodeAnswer, toPublic, type PublicExercise } from "@/server/engine/public-view";
import { newCard } from "@/server/engine/fsrs";
import { addActivity, recordError, updateSkill } from "./learner-model";
import { getEnrollment, getLanguage, LearningError } from "./learning";

export type ReadingFit = "easy" | "recommended" | "challenging";

/** Where a text sits relative to the learner's level. */
export function readingFit(textLevel: Cefr, learnerLevel: Cefr | null): ReadingFit {
  const d = cefrIndex(textLevel) - cefrIndex(learnerLevel ?? "A0");
  if (d < 0) return "easy";
  if (d <= 1) return "recommended";
  return "challenging";
}

export const XP_READING = { perCorrect: 5 };

export async function listReadings(db: DB, user: User, languageCode: string) {
  const enrollment = await getEnrollment(db, user.id, languageCode);
  const rows = await db
    .select({
      id: s.readings.id,
      cefr: s.readings.cefr,
      title: s.readings.title,
      subtitle: s.readings.subtitle,
      genre: s.readings.genre,
      source: s.readings.source,
      wordCount: s.readings.wordCount,
      glossary: s.readings.glossary,
      firstScore: s.readingProgress.firstScore,
      bestScore: s.readingProgress.bestScore,
    })
    .from(s.readings)
    .leftJoin(s.readingProgress, and(eq(s.readingProgress.readingId, s.readings.id), eq(s.readingProgress.userId, user.id)))
    .where(eq(s.readings.languageCode, languageCode))
    .orderBy(asc(s.readings.position));
  const saved = await savedVocabIds(db, user.id, rows.flatMap((r) => r.glossary.map((g) => g.vocabId)));
  const level = enrollment?.estimatedLevel ?? null;
  return {
    level,
    readings: rows.map(({ glossary, ...r }) => ({
      ...r,
      fit: readingFit(r.cefr, level),
      glossed: glossary.length,
      glossedSaved: glossary.filter((g) => saved.has(g.vocabId)).length,
      done: r.firstScore !== null,
    })),
  };
}

/** The first text at the learner's level (or one above) not read yet, for study suggestions. */
export async function nextRecommendedReading(db: DB, userId: string, languageCode: string, level: Cefr | null) {
  const rows = await db
    .select({ id: s.readings.id, title: s.readings.title, cefr: s.readings.cefr, done: s.readingProgress.readingId })
    .from(s.readings)
    .leftJoin(s.readingProgress, and(eq(s.readingProgress.readingId, s.readings.id), eq(s.readingProgress.userId, userId)))
    .where(eq(s.readings.languageCode, languageCode))
    .orderBy(asc(s.readings.position));
  const r = rows.find((x) => x.done === null && readingFit(x.cefr, level) === "recommended");
  return r ? { id: r.id, title: r.title, cefr: r.cefr } : null;
}

async function savedVocabIds(db: DB, userId: string, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await db
    .select({ id: s.srsCards.vocabItemId })
    .from(s.srsCards)
    .where(and(eq(s.srsCards.userId, userId), inArray(s.srsCards.vocabItemId, ids)));
  return new Set(rows.map((r) => r.id));
}

export interface GlossEntry {
  vocabId: string;
  term: string;
  /** Stressed or annotated form (e.g. Russian with stress marks). */
  reading: string | null;
  match: string[];
  translation: string;
  partOfSpeech: string;
  gender: string | null;
  ipa: string | null;
  notes: string | null;
  example: string | null;
  exampleTranslation: string | null;
  details: (typeof s.vocabItems.$inferSelect)["details"];
  saved: boolean;
}

export async function getReading(db: DB, user: User, readingId: string) {
  const reading = await db.query.readings.findFirst({ where: eq(s.readings.id, readingId) });
  if (!reading) throw new LearningError("not_found", "Testo non trovato.");
  const lang = await getLanguage(db, reading.languageCode);
  const enrollment = await getEnrollment(db, user.id, reading.languageCode);
  if (!lang || !enrollment) throw new LearningError("forbidden", "Iscriviti a questa lingua per leggere i suoi testi.");

  const ids = reading.glossary.map((g) => g.vocabId);
  const items = ids.length ? await db.select().from(s.vocabItems).where(inArray(s.vocabItems.id, ids)) : [];
  const byId = new Map(items.map((v) => [v.id, v]));
  const saved = await savedVocabIds(db, user.id, ids);
  const nl = user.nativeLanguage;
  const glossary: GlossEntry[] = reading.glossary.flatMap((g) => {
    const v = byId.get(g.vocabId);
    if (!v) return [];
    return [
      {
        vocabId: v.id,
        term: v.term,
        reading: v.reading,
        match: g.match,
        translation: v.translation[nl] ?? v.translation.it ?? "",
        partOfSpeech: v.partOfSpeech,
        gender: v.gender,
        ipa: v.ipa,
        notes: v.notes ? (v.notes[nl] ?? v.notes.it ?? null) : null,
        example: v.example,
        exampleTranslation: v.exampleTranslation ? (v.exampleTranslation[nl] ?? v.exampleTranslation.it ?? null) : null,
        details: v.details,
        saved: saved.has(v.id),
      },
    ];
  });

  const answered = await firstAndLastAnswers(db, user.id, reading.questions.map((q) => q.id));
  const progress = await db.query.readingProgress.findFirst({ where: and(eq(s.readingProgress.userId, user.id), eq(s.readingProgress.readingId, reading.id)) });

  return {
    reading: {
      id: reading.id,
      languageCode: reading.languageCode,
      cefr: reading.cefr,
      title: reading.title,
      subtitle: reading.subtitle[nl] ?? reading.subtitle.it ?? "",
      genre: reading.genre,
      source: reading.source,
      wordCount: reading.wordCount,
      paragraphs: reading.paragraphs.map((p) => ({ text: p.text, translation: p.translation[nl] ?? p.translation.it ?? "" })),
      notes: reading.notes.map((n) => ({ anchor: n.anchor, kind: n.kind, note: n.note[nl] ?? n.note.it ?? "" })),
    },
    glossary,
    questions: reading.questions.map((q) => ({
      id: q.id,
      skill: q.skill,
      view: toPublic(q.payload, questionSeed(user.id, q.id), nl) as PublicExercise,
      answered: answered.get(q.id)?.first !== undefined,
    })),
    progress: progress ? { firstScore: progress.firstScore, bestScore: progress.bestScore, attempts: progress.attempts } : null,
    fit: readingFit(reading.cefr, enrollment.estimatedLevel),
    language: { code: lang.code, locale: lang.config.speech.locale, keyboard: lang.config.orthography.keyboard },
  };
}

const questionSeed = (userId: string, questionId: string) => `${userId}:${questionId}`;

/** First and latest score for each question (from exercise_attempts, which also stores reading answers). */
async function firstAndLastAnswers(db: DB, userId: string, questionIds: string[]) {
  const out = new Map<string, { first: number; last: number; count: number }>();
  if (questionIds.length === 0) return out;
  const rows = await db
    .select({ id: s.exerciseAttempts.exerciseId, score: s.exerciseAttempts.score, firstTry: s.exerciseAttempts.firstTry })
    .from(s.exerciseAttempts)
    .where(and(eq(s.exerciseAttempts.userId, userId), inArray(s.exerciseAttempts.exerciseId, questionIds)))
    .orderBy(asc(s.exerciseAttempts.createdAt));
  for (const r of rows) {
    const prev = out.get(r.id);
    out.set(r.id, { first: prev?.first ?? r.score, last: r.score, count: (prev?.count ?? 0) + 1 });
  }
  return out;
}

export interface ReadingCheckResult extends EvaluationResult {
  firstTry: boolean;
  xp: number;
  /** Set once every question has been answered at least once. */
  completion: { firstScore: number; lastScore: number; bestScore: number } | null;
}

export async function checkReadingAnswer(
  db: DB,
  user: User,
  input: { readingId: string; questionId: string; answer: unknown; responseMs?: number },
): Promise<ReadingCheckResult> {
  const reading = await db.query.readings.findFirst({ where: eq(s.readings.id, input.readingId) });
  if (!reading) throw new LearningError("not_found", "Testo non trovato.");
  const question = reading.questions.find((q) => q.id === input.questionId);
  if (!question) throw new LearningError("invalid", "Domanda non appartenente a questo testo.");
  const enrollment = await getEnrollment(db, user.id, reading.languageCode);
  const lang = await getLanguage(db, reading.languageCode);
  if (!enrollment || !lang) throw new LearningError("forbidden", "Iscriviti a questa lingua per leggere i suoi testi.");

  const ctx = {
    nativeLanguage: user.nativeLanguage,
    usesSpaces: lang.config.script.usesSpaces,
    diacritics: lang.config.orthography.diacritics,
    extraIgnoredChars: lang.config.orthography.extraIgnoredChars,
    skill: question.skill,
  };
  let result: EvaluationResult;
  let decoded: unknown;
  try {
    decoded = decodeAnswer(question.payload, questionSeed(user.id, question.id), input.answer);
    result = evaluate(question.payload, decoded, ctx);
  } catch {
    throw new LearningError("invalid", "Formato della risposta non valido.");
  }

  const previous = await firstAndLastAnswers(db, user.id, [question.id]);
  const firstTry = !previous.has(question.id);
  const xp = firstTry && result.verdict === "correct" ? XP_READING.perCorrect : 0;

  return db.transaction(async (tx) => {
    await tx.insert(s.exerciseAttempts).values({
      userId: user.id,
      lessonAttemptId: null,
      exerciseId: question.id,
      languageCode: reading.languageCode,
      skill: question.skill,
      answer: input.answer as object,
      verdict: result.verdict,
      score: result.score,
      errorType: result.errorType,
      topics: question.topics,
      responseMs: input.responseMs ?? null,
      firstTry,
    });
    if (firstTry && result.verdict !== "skipped") {
      await updateSkill(tx, user.id, reading.languageCode, question.skill, result.score);
      // Topic mastery is not updated: it drives weak-point sessions, which draw on lesson
      // exercises only. Comprehension is tracked through the skill score and error patterns.
      if (result.errorType) await recordError(tx, user.id, reading.languageCode, result.errorType, question.topics, { given: describeAnswer(question.payload, decoded, ctx), expected: result.expected });
      await addActivity(tx, user.id, user.timezone, { xp, exercises: 1, correct: result.verdict === "correct" ? 1 : 0 });
    }

    // Completion: every question answered at least once.
    const all = await firstAndLastAnswers(tx as unknown as DB, user.id, reading.questions.map((q) => q.id));
    let completion: ReadingCheckResult["completion"] = null;
    if (all.size === reading.questions.length) {
      const vals = [...all.values()];
      const firstScore = vals.reduce((a, v) => a + v.first, 0) / vals.length;
      const lastScore = vals.reduce((a, v) => a + v.last, 0) / vals.length;
      const attempts = Math.max(...vals.map((v) => v.count));
      const [row] = await tx
        .insert(s.readingProgress)
        .values({ userId: user.id, readingId: reading.id, languageCode: reading.languageCode, attempts, firstScore, bestScore: lastScore })
        .onConflictDoUpdate({
          target: [s.readingProgress.userId, s.readingProgress.readingId],
          set: { attempts, bestScore: sql`greatest(${s.readingProgress.bestScore}, ${lastScore})`, updatedAt: new Date() },
        })
        .returning();
      completion = { firstScore: row!.firstScore, lastScore, bestScore: row!.bestScore };
    }
    return { ...result, firstTry, xp, completion };
  });
}

/** Adds a word (from a reading glossary or the course) to the learner's spaced repetition. */
export async function saveWordForReview(db: DB, user: User, vocabId: string): Promise<{ added: boolean }> {
  const v = await db.query.vocabItems.findFirst({ where: eq(s.vocabItems.id, vocabId) });
  if (!v) throw new LearningError("not_found", "Parola non trovata.");
  const enrollment = await getEnrollment(db, user.id, v.languageCode);
  if (!enrollment) throw new LearningError("forbidden", "Iscriviti a questa lingua per salvarne le parole.");
  const inserted = await db
    .insert(s.srsCards)
    .values({ userId: user.id, languageCode: v.languageCode, vocabItemId: v.id, ...newCard(new Date()) })
    .onConflictDoNothing()
    .returning({ id: s.srsCards.id });
  return { added: inserted.length > 0 };
}
