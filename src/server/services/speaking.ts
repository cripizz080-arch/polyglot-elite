/**
 * Speaking Studio: the learner records spoken answers; the server transcribes them and measures
 * what can honestly be measured, then an evaluation closes every session.
 *
 *  - Transcription: the server's speech recogniser (faster-whisper, or OpenAI if configured),
 *    with word timings and confidences. The audio is processed in memory and never stored.
 *    Without a server recogniser the browser's own recognition is used: transcript only, so
 *    fluency and intelligibility are reported as not measured.
 *  - Measured per turn: fluency (pauses, runs, fillers, rate), intelligibility (recogniser
 *    confidence per word), and for read-aloud tasks the word-by-word alignment with the text;
 *    grammar issues found by LanguageTool in the transcript (spelling and punctuation are
 *    ignored: they belong to the recogniser, not to the speaker).
 *  - AI (when configured, within the daily budget): the interlocutor of role-plays, and the final
 *    evaluation of grammar, vocabulary, coherence and appropriateness with an error list.
 *
 * "Pronunciation" here means intelligibility to a speech recogniser, not a phonetic analysis:
 * the report says so.
 */
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr, ErrorType, SpeakingCriterion, SpeakingReport } from "@/server/db/schema";
import { AiError, getTutorProvider, type TutorProvider } from "@/server/ai";
import { checkGrammar, grammarCheckerConfigured, GrammarCheckError, CATEGORY_LABELS, type WritingErrorCategory } from "@/server/language/grammar";
import { textMetrics } from "@/server/language/text-metrics";
import { sttProvider, transcribe, SttError, type Transcript } from "@/server/speech/stt";
import { alignReadAloud, clarityMetrics, fluencyMetrics, type ReadAloudResult } from "@/server/speech/metrics";
import { cefrIndex } from "@/content/cefr";
import { CEFR_LEVELS } from "@/content/types";
import { assertExamSpeakingOpen } from "./exam-time";
import { LearningError, getEnrollment, getLanguage } from "./learning";
import { syncCourseLevel } from "./level";
import { trackWords } from "./word-tracking";
import { addActivity, recordError, updateSkill, recordEvidence, EVIDENCE_WEIGHT, updateTopics } from "./learner-model";
import { readingFit } from "./reading";
import { hasAiBudget, recordAiUsage } from "./ai-usage";

type User = typeof s.users.$inferSelect;
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
export const MAX_ROLEPLAY_TURNS = 8;
export const XP_SPEAKING = 15;
/** The recogniser must be this sure that the learner spoke another language to say so. */
const WRONG_LANGUAGE_P = 0.6;
/** Categories of the transcript that are about the speaker, not the recogniser. */
const SPOKEN_CATEGORIES = new Set<WritingErrorCategory>(["grammar", "lexical", "syntax", "register"]);
const WEIGHT: Record<string, number> = { grammar: 1, lexical: 1, syntax: 1, register: 0.75, coherence: 0.75 };
const ERROR_TYPE: Record<string, ErrorType> = { grammar: "grammar", lexical: "lexical", syntax: "syntax", register: "register", coherence: "coherence" };
const CRITERION_WEIGHTS = { grammar: 0.2, vocabulary: 0.2, fluency: 0.2, coherence: 0.15, pronunciation: 0.15, appropriateness: 0.1 } as const;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/* ───────────── AI schemas ───────────── */

const spokenErrorSchema = z.object({
  turn: z.number().int().describe("Index of the learner's turn (0-based) where the error occurs."),
  given: z.string().describe("What the learner said, quoted from the transcript."),
  corrected: z.string().describe("The corrected form."),
  category: z.enum(["grammar", "lexical", "syntax", "register", "coherence"]),
  explanation: z.string().describe("Italian: what is wrong and why, naming the rule."),
});
const criterionSchema = z.object({ score: z.number().int().describe("0-5, against the expectations of the task's CEFR level"), comment: z.string().describe("Italian, one or two sentences") });

export const speakingFinalSchema = z.object({
  criteria: z.object({ grammar: criterionSchema, vocabulary: criterionSchema, coherence: criterionSchema, appropriateness: criterionSchema }),
  errors: z.array(spokenErrorSchema).describe("The learner's real errors, most important first (max 12)."),
  strengths: z.array(z.string()).describe("Italian, 1-3 concrete strengths."),
  priorities: z.array(z.string()).describe("Italian, 1-3 concrete things to work on next, most important first."),
  levelShown: z.enum(CEFR_LEVELS.filter((l) => l !== "A0") as [Exclude<Cefr, "A0">, ...Exclude<Cefr, "A0">[]]).describe("CEFR level this performance demonstrates (an estimate)."),
});

export const roleplayTurnSchema = z.object({
  reply: z.string().describe("Your next line, in character, in the target language: natural, 1-3 sentences, adapted to the learner's level. Never correct the learner inside the reply."),
  corrections: z
    .array(z.object({ given: z.string(), corrected: z.string(), category: z.enum(["grammar", "lexical", "syntax", "register"]), explanation: z.string().describe("Italian") }))
    .describe("Real errors in the learner's last line (not recognition artefacts). Empty if none."),
  goalReached: z.boolean().describe("True when the learner has achieved the goal of the role-play."),
});

const TRANSCRIPT_NOTE =
  "The learner's words come from automatic speech recognition: ignore punctuation and capitalisation, never report spelling, and treat an odd word as a possible recognition error unless the context shows it is the speaker's mistake.";

/* ───────────── Queries ───────────── */

async function getTaskRow(db: DB | Tx, taskId: string) {
  const row = await db.query.speakingTasks.findFirst({ where: eq(s.speakingTasks.id, taskId) });
  if (!row) throw new LearningError("not_found", "Attività non trovata.");
  return row;
}

async function requireEnrollment(db: DB | Tx, user: User, languageCode: string) {
  const e = await getEnrollment(db, user.id, languageCode);
  if (!e) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  return e;
}

/** How many recorded turns a task has (roleplay: up to MAX_ROLEPLAY_TURNS). */
export function turnCount(task: Pick<s.SpeakingTaskRow["data"], "kind" | "questions">): number {
  if (task.kind === "answer") return task.questions.length;
  if (task.kind === "roleplay") return MAX_ROLEPLAY_TURNS;
  return 1;
}

export function speakingServices() {
  return { stt: sttProvider() !== null, grammar: grammarCheckerConfigured(), ai: getTutorProvider() !== null };
}

export async function listSpeakingTasks(db: DB, user: User, languageCode: string) {
  const enrollment = await requireEnrollment(db, user, languageCode);
  const tasks = await db.select().from(s.speakingTasks).where(eq(s.speakingTasks.languageCode, languageCode)).orderBy(s.speakingTasks.position);
  const sessions = await db
    .select({ taskId: s.speakingSessions.taskId, status: s.speakingSessions.status, score: s.speakingSessions.score })
    .from(s.speakingSessions)
    .where(and(eq(s.speakingSessions.userId, user.id), eq(s.speakingSessions.languageCode, languageCode), eq(s.speakingSessions.mode, "lab")));
  return tasks.map((t) => {
    const done = sessions.filter((x) => x.taskId === t.id && x.status === "done");
    return {
      id: t.id,
      cefr: t.cefr,
      kind: t.kind,
      title: t.data.title.it,
      speakSeconds: t.data.speakSeconds,
      turns: t.kind === "roleplay" ? null : turnCount(t.data),
      fit: readingFit(t.cefr, enrollment.estimatedLevel),
      sessions: done.length,
      bestScore: done.length ? Math.max(...done.map((x) => x.score ?? 0)) : null,
      needsAi: t.kind === "roleplay",
    };
  });
}

function publicTask(t: s.SpeakingTaskRow, revealModel: boolean) {
  const { modelAnswer, ...rest } = t.data;
  return { ...rest, modelAnswer: revealModel ? (modelAnswer ?? null) : null };
}

function publicTurn(t: typeof s.speakingTurns.$inferSelect) {
  return {
    index: t.index,
    prompt: t.prompt,
    transcript: t.transcript,
    engine: t.engine,
    measures: t.measures,
    issues: t.issues,
    analysis: t.analysis,
    reply: t.reply,
    detectedLanguage: t.detectedLanguage,
  };
}

async function sessionTurns(db: DB | Tx, sessionId: string) {
  return db.select().from(s.speakingTurns).where(eq(s.speakingTurns.sessionId, sessionId)).orderBy(asc(s.speakingTurns.index));
}

async function publicSession(db: DB | Tx, session: typeof s.speakingSessions.$inferSelect, task: s.SpeakingTaskRow) {
  const turns = await sessionTurns(db, session.id);
  const last = turns.at(-1);
  const finished = session.status === "done" || (task.kind === "roleplay" ? Boolean(last && (last.measures as { goalReached?: boolean }).goalReached) || turns.length >= MAX_ROLEPLAY_TURNS : turns.length >= turnCount(task.data));
  return {
    id: session.id,
    status: session.status,
    mode: session.mode,
    turns: turns.map(publicTurn),
    /** What the learner answers next (null when every turn is recorded). */
    next: finished ? null : { index: turns.length, prompt: nextPrompt(task, turns) },
    report: session.report,
    score: session.score,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
  };
}

function nextPrompt(task: s.SpeakingTaskRow, turns: { reply: string | null }[]): string {
  const d = task.data;
  if (d.kind === "answer") return d.questions[turns.length]?.text ?? "";
  if (d.kind === "roleplay") return turns.at(-1)?.reply ?? d.roleplay!.opening;
  if (d.kind === "read_aloud") return d.text!;
  return d.prompt;
}

export async function getSpeakingTask(db: DB, user: User, taskId: string) {
  const task = await getTaskRow(db, taskId);
  const enrollment = await requireEnrollment(db, user, task.languageCode);
  const active = await db.query.speakingSessions.findFirst({
    where: and(eq(s.speakingSessions.userId, user.id), eq(s.speakingSessions.taskId, taskId), eq(s.speakingSessions.mode, "lab"), eq(s.speakingSessions.status, "active")),
  });
  const history = await db
    .select({ id: s.speakingSessions.id, score: s.speakingSessions.score, completedAt: s.speakingSessions.completedAt })
    .from(s.speakingSessions)
    .where(and(eq(s.speakingSessions.userId, user.id), eq(s.speakingSessions.taskId, taskId), eq(s.speakingSessions.mode, "lab"), eq(s.speakingSessions.status, "done")))
    .orderBy(desc(s.speakingSessions.completedAt))
    .limit(10);
  return {
    task: publicTask(task, history.length > 0),
    media: task.media,
    fit: readingFit(task.cefr, enrollment.estimatedLevel),
    session: active ? await publicSession(db, active, task) : null,
    history,
    services: speakingServices(),
    consent: user.voiceConsentAt !== null,
  };
}

/** Starts (or resumes) a session. Role-plays need the AI interlocutor. */
export async function startSpeakingSession(db: DB, user: User, taskId: string, opts: { mode?: s.LabMode; examAttemptId?: string | null; provider?: TutorProvider | null } = {}) {
  const mode = opts.mode ?? "lab";
  const task = await getTaskRow(db, taskId);
  await requireEnrollment(db, user, task.languageCode);
  const provider = opts.provider === undefined ? getTutorProvider() : opts.provider;
  if (task.kind === "roleplay" && !provider) throw new LearningError("invalid", "I dialoghi richiedono l'interlocutore AI, che non è configurato su questo server.");
  const existing = await db.query.speakingSessions.findFirst({
    where: and(eq(s.speakingSessions.userId, user.id), eq(s.speakingSessions.taskId, taskId), eq(s.speakingSessions.mode, mode), eq(s.speakingSessions.status, "active")),
  });
  if (existing && (mode === "lab" || existing.examAttemptId === (opts.examAttemptId ?? null))) return publicSession(db, existing, task);
  const [row] = await db.insert(s.speakingSessions).values({ userId: user.id, languageCode: task.languageCode, taskId, mode, examAttemptId: opts.examAttemptId ?? null }).returning();
  return publicSession(db, row!, task);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ownedActiveSession(db: DB | Tx, user: User, sessionId: string) {
  if (!UUID.test(sessionId)) throw new LearningError("not_found", "Sessione non trovata.");
  const session = await db.query.speakingSessions.findFirst({ where: and(eq(s.speakingSessions.id, sessionId), eq(s.speakingSessions.userId, user.id)) });
  if (!session) throw new LearningError("not_found", "Sessione non trovata.");
  if (session.status !== "active") throw new LearningError("invalid", "Questa sessione è già conclusa.");
  return session;
}

/** The learner's answer: a recording (transcribed on the server) or the browser's transcript. */
export type SpokenInput = { audio: Uint8Array; mime: string } | { transcript: string; durationSec: number };

export const browserTranscriptSchema = z.object({
  transcript: z.string().trim().min(1, "Non ho sentito niente: riprova.").max(4000),
  durationSec: z.number().min(0.5).max(600),
});

/**
 * Records one turn: transcription, measures, grammar issues and, in role-plays, the AI's reply.
 */
export async function submitSpeakingTurn(db: DB, user: User, sessionId: string, input: SpokenInput, opts: { provider?: TutorProvider | null } = {}) {
  if (!user.voiceConsentAt) throw new LearningError("forbidden", "Per registrare serve il consenso all'uso del microfono (Impostazioni).");
  const session = await ownedActiveSession(db, user, sessionId);
  if (session.examAttemptId) await assertExamSpeakingOpen(db, user.id, session.examAttemptId);
  const task = await getTaskRow(db, session.taskId);
  const turns = await sessionTurns(db, session.id);
  const view = await publicSession(db, session, task);
  if (!view.next) throw new LearningError("invalid", "Hai già registrato tutte le risposte: chiudi la sessione per la valutazione.");
  const prompt = view.next.prompt;
  const lang = task.languageCode;

  let t: Transcript;
  if ("audio" in input) {
    if (input.audio.byteLength > MAX_AUDIO_BYTES) throw new LearningError("invalid", "Registrazione troppo lunga.");
    if (input.audio.byteLength < 1000) throw new LearningError("invalid", "La registrazione è vuota: riprova.");
    try {
      t = await transcribe(input.audio, input.mime, lang);
    } catch (err) {
      if (err instanceof SttError) throw new LearningError("invalid", err.message);
      throw err;
    }
  } else {
    const b = browserTranscriptSchema.parse(input);
    t = { text: b.transcript, language: lang, duration: b.durationSec, detectedLanguage: null, detectedProbability: null, words: [], engine: "browser" };
  }
  if (!t.text.trim()) throw new LearningError("invalid", "Non ho riconosciuto parole nella registrazione: parla più vicino al microfono e riprova.");

  const timed = t.words.length > 0;
  const fluency = timed ? fluencyMetrics(t, lang) : null;
  const clarity = timed ? clarityMetrics(t) : null;
  const reading: ReadAloudResult | null = task.kind === "read_aloud" && timed ? alignReadAloud(task.data.text!, t) : null;
  const words = textMetrics(t.text, lang).words;
  const measures: Record<string, unknown> = {
    duration: round(t.duration, 1),
    words,
    speechRate: t.duration > 0 ? Math.round((words / t.duration) * 60) : 0,
    fluency,
    clarity,
    reading,
  };

  let issues: { category: string; fragment: string; message: string; replacements: string[] }[] = [];
  if (task.kind !== "read_aloud" && grammarCheckerConfigured()) {
    try {
      const found = await checkGrammar(t.text, lang, []);
      issues = found.filter((i) => SPOKEN_CATEGORIES.has(i.category)).map((i) => ({ category: i.category, fragment: i.fragment, message: i.message, replacements: i.replacements }));
    } catch (err) {
      if (!(err instanceof GrammarCheckError)) throw err;
    }
  }

  const wrongLanguage = t.detectedLanguage !== null && t.detectedLanguage !== lang && (t.detectedProbability ?? 0) >= WRONG_LANGUAGE_P;

  // Role-play: the AI interlocutor answers in character and notes the errors of this line.
  let reply: string | null = null;
  let analysis: s.TutorAnalysis | null = null;
  if (task.kind === "roleplay") {
    const provider = opts.provider === undefined ? getTutorProvider() : opts.provider;
    if (!provider) throw new LearningError("invalid", "L'interlocutore AI non è configurato su questo server.");
    if (!(await hasAiBudget(db, user.id))) throw new LearningError("invalid", "Hai raggiunto il limite giornaliero di richieste AI: riprova domani.");
    const enrollment = await requireEnrollment(db, user, lang);
    const language = (await getLanguage(db, lang))!;
    const rp = task.data.roleplay!;
    const history: { role: "user" | "assistant"; content: string }[] = [{ role: "assistant", content: rp.opening }];
    for (const tu of turns) {
      history.push({ role: "user", content: tu.transcript });
      if (tu.reply) history.push({ role: "assistant", content: tu.reply });
    }
    history.push({ role: "user", content: t.text });
    const system = [
      `You are the conversation partner in a spoken role-play for a learner of ${language.name.en ?? language.name.it} (estimated level ${enrollment.estimatedLevel}, task level ${task.cefr}).`,
      `Situation: ${task.data.prompt}`,
      `Your role: ${rp.aiRole.it}. The learner's role: ${rp.learnerRole.it}. The learner's goal: ${rp.goal.it}.`,
      `Stay in character, speak only ${language.name.en ?? language.name.it}, keep each line short and natural, and adapt your language to level ${task.cefr}. Move the conversation towards the goal, but let the learner do the work.`,
      wrongLanguage ? "The learner did not speak the target language in their last line: gently ask them, in character, to say it in the target language." : "",
      TRANSCRIPT_NOTE,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const out = await provider.generateStructured({ system, messages: history, schema: roleplayTurnSchema, schemaName: "speaking_roleplay_turn", maxTokens: 2000 });
      await recordAiUsage(db, user.id, "speaking");
      reply = out.reply;
      measures.goalReached = out.goalReached;
      analysis = {
        corrections: out.corrections.map((c) => ({ type: c.category, original: c.given, corrected: c.corrected, explanation: c.explanation, rule: "", alternatives: [], avoidTip: "" })),
        betterVersion: null,
        vocabularyTips: [],
        nextStepHint: null,
      };
    } catch (err) {
      if (err instanceof AiError) throw new LearningError("invalid", err.message);
      throw err;
    }
  }

  await db.insert(s.speakingTurns).values({
    sessionId: session.id,
    index: turns.length,
    prompt,
    transcript: t.text,
    engine: t.engine,
    measures,
    issues,
    analysis,
    reply,
    detectedLanguage: t.detectedLanguage,
  });
  return { session: await publicSession(db, session, task), wrongLanguage };
}

/** Removes the last recorded turn, so the learner can record it again. */
export async function discardLastTurn(db: DB, user: User, sessionId: string) {
  const session = await ownedActiveSession(db, user, sessionId);
  if (session.mode === "exam") throw new LearningError("invalid", "In una prova d'esame le risposte registrate non si cancellano.");
  const task = await getTaskRow(db, session.taskId);
  const turns = await sessionTurns(db, session.id);
  const last = turns.at(-1);
  if (!last) throw new LearningError("invalid", "Non c'è niente da cancellare.");
  await db.delete(s.speakingTurns).where(eq(s.speakingTurns.id, last.id));
  return publicSession(db, session, task);
}

/* ───────────── Report ───────────── */

type TurnRow = typeof s.speakingTurns.$inferSelect;
interface TurnMeasures {
  duration: number;
  words: number;
  fluency: ReturnType<typeof fluencyMetrics> | null;
  clarity: ReturnType<typeof clarityMetrics> | null;
  reading: ReadAloudResult | null;
}

/** Report from the measurable criteria; the AI's judgement, when present, is merged in by the caller. */
export function measuredReport(task: Pick<s.SpeakingTaskRow, "kind" | "cefr" | "languageCode">, turns: Pick<TurnRow, "index" | "transcript" | "measures" | "issues" | "analysis" | "detectedLanguage">[]): SpeakingReport {
  const m = turns.map((t) => t.measures as unknown as TurnMeasures);
  const timed = m.filter((x) => x.fluency);
  const speakingTime = m.reduce((a, x) => a + (x.fluency?.speakingTime ?? x.duration), 0);
  const words = m.reduce((a, x) => a + x.words, 0);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const fluencyScore = avg(timed.map((x) => x.fluency!.score));
  const meanConfidence = avg(m.filter((x) => x.clarity?.meanConfidence !== null && x.clarity).map((x) => x.clarity!.meanConfidence!));
  const clarityScore = avg(m.filter((x) => x.clarity?.score !== null && x.clarity).map((x) => x.clarity!.score!));
  const readAccuracy = avg(m.filter((x) => x.reading).map((x) => x.reading!.accuracy));
  const readAloud = task.kind === "read_aloud";

  const crit = (score: number | null, comment: string | null, source: SpeakingCriterion["source"] = score === null ? null : "measured"): SpeakingCriterion => ({ score: score === null ? null : round(score), comment, source });
  const notTimed = "Non misurato: serve il riconoscimento vocale sul server (con i tempi di ogni parola).";

  const fluency = fluencyScore === null ? crit(null, notTimed) : crit(fluencyScore, "Misurata su pause, lunghezza dei tratti senza pause, esitazioni e velocità.");
  const pronunciation = readAloud
    ? readAccuracy === null
      ? crit(null, notTimed)
      : crit(0.7 * readAccuracy + 0.3 * (clarityScore ?? readAccuracy), "Confronto parola per parola tra il testo e ciò che il riconoscitore ha capito, più la sua sicurezza su ogni parola. Non è un'analisi fonetica dettagliata.")
    : clarityScore === null
      ? crit(null, notTimed)
      : crit(clarityScore, "Intelligibilità: quanto il riconoscitore vocale era sicuro di ogni parola. Non è un'analisi fonetica dettagliata.");

  let grammar = crit(null, readAloud ? "Non pertinente nella lettura ad alta voce." : "Non valutata: il correttore non è configurato.");
  let vocabulary = crit(null, readAloud ? "Non pertinente nella lettura ad alta voce." : null);
  if (!readAloud) {
    const allText = turns.map((t) => t.transcript).join(" ");
    if (grammarCheckerConfigured()) {
      const w = turns.flatMap((t) => t.issues).reduce((a, i) => a + (WEIGHT[i.category] ?? 1), 0);
      const density = words ? (w / words) * 100 : 0;
      grammar = crit(clamp(1 - density / 12), "Stima automatica: errori trovati dal correttore nella trascrizione, ogni 100 parole.");
    }
    const tm = textMetrics(allText, task.languageCode);
    const target = 0.5 + 0.05 * cefrIndex(task.cefr);
    vocabulary = crit(clamp(tm.lexicalVariety / target), "Stima automatica: varietà delle parole usate.");
  }
  const notAi = "Non valutato: richiede la valutazione AI, non configurata o non disponibile.";
  const errors: SpeakingReport["errors"] = [];
  for (const t of turns) {
    for (const i of t.issues) errors.push({ category: i.category, given: i.fragment, corrected: i.replacements[0] ?? null, explanation: i.message, turn: t.index });
    for (const c of t.analysis?.corrections ?? []) errors.push({ category: c.type, given: c.original, corrected: c.corrected, explanation: c.explanation, turn: t.index });
  }
  return {
    criteria: {
      grammar,
      vocabulary,
      fluency,
      coherence: crit(null, readAloud ? "Non pertinente nella lettura ad alta voce." : notAi),
      pronunciation,
      appropriateness: crit(null, readAloud ? "Non pertinente nella lettura ad alta voce." : notAi),
    },
    measures: {
      speakingTime: round(speakingTime, 1),
      words,
      speechRate: speakingTime > 0 ? Math.round((words / speakingTime) * 60) : 0,
      meanLengthOfRun: round(avg(timed.map((x) => x.fluency!.meanLengthOfRun)) ?? 0, 1),
      longPauses: timed.reduce((a, x) => a + x.fluency!.longPauses, 0),
      fillers: timed.reduce((a, x) => a + x.fluency!.fillers, 0),
      meanConfidence: meanConfidence === null ? null : round(meanConfidence),
      readAccuracy: readAccuracy === null ? null : round(readAccuracy),
    },
    errors,
    unclearWords: [...new Set(m.flatMap((x) => x.clarity?.unclearWords.map((u) => u.word) ?? []))].slice(0, 20),
    strengths: [],
    priorities: [],
    ai: false,
    wrongLanguageTurns: turns.filter((t) => t.detectedLanguage && t.detectedLanguage !== task.languageCode).map((t) => t.index),
  };
}

/** Weighted mean of the criteria that were assessed. */
export function speakingScore(criteria: SpeakingReport["criteria"]): number | null {
  let sum = 0;
  let weight = 0;
  for (const [k, w] of Object.entries(CRITERION_WEIGHTS)) {
    const sc = criteria[k as keyof typeof criteria].score;
    if (sc === null) continue;
    sum += w * sc;
    weight += w;
  }
  return weight ? round(sum / weight) : null;
}

/** Closes the session: final evaluation (AI when available) and update of the learner model. */
export async function finishSpeakingSession(db: DB, user: User, sessionId: string, opts: { provider?: TutorProvider | null; fromExam?: boolean } = {}) {
  const session = await ownedActiveSession(db, user, sessionId);
  if (session.mode === "exam" && !opts.fromExam) throw new LearningError("invalid", "Questa prova si chiude consegnando la sezione dell'esame.");
  const task = await getTaskRow(db, session.taskId);
  const turns = await sessionTurns(db, session.id);
  if (turns.length === 0) throw new LearningError("invalid", "Registra almeno una risposta prima di chiudere la sessione.");
  const report = measuredReport(task, turns);
  const notes: string[] = [];

  const provider = opts.provider === undefined ? getTutorProvider() : opts.provider;
  if (provider && task.kind !== "read_aloud") {
    if (await hasAiBudget(db, user.id)) {
      const language = (await getLanguage(db, task.languageCode))!;
      const d = task.data;
      const system = [
        `You are an examiner assessing a spoken performance in ${language.name.en ?? language.name.it} by an Italian-speaking learner. Task level: ${task.cefr}. Task type: ${task.kind}.`,
        `Task: ${d.prompt}`,
        d.points.length ? `Points to cover: ${d.points.join("; ")}` : "",
        d.kind === "roleplay" ? `Role-play goal: ${d.roleplay!.goal.it}` : "",
        `Expected register: ${d.register}.`,
        "Score each criterion 0-5 against what this CEFR level requires (3 = adequate for the level). Write comments, strengths and priorities in Italian, concretely, quoting the learner's words.",
        TRANSCRIPT_NOTE,
      ]
        .filter(Boolean)
        .join("\n");
      const content = turns
        .map((t) => `Turn ${t.index}\nPrompt: ${t.prompt}\nLearner (${round((t.measures as unknown as TurnMeasures).duration, 0)} s): ${t.transcript}${t.reply ? `\nInterlocutor: ${t.reply}` : ""}`)
        .join("\n\n");
      try {
        const out = await provider.generateStructured({ system, messages: [{ role: "user", content }], schema: speakingFinalSchema, schemaName: "speaking_final_review", maxTokens: 6000 });
        await recordAiUsage(db, user.id, "speaking");
        const c = (x: { score: number; comment: string }): SpeakingCriterion => ({ score: round(clamp(x.score / 5)), comment: x.comment, source: "ai" });
        report.criteria.grammar = c(out.criteria.grammar);
        report.criteria.vocabulary = c(out.criteria.vocabulary);
        report.criteria.coherence = c(out.criteria.coherence);
        report.criteria.appropriateness = c(out.criteria.appropriateness);
        // The AI's list replaces the automatic one (it sees the context); role-play corrections stay.
        const rp = report.errors.filter((e) => turns.find((t) => t.index === e.turn)?.analysis?.corrections.some((x) => x.original === e.given));
        report.errors = [...out.errors.map((e) => ({ category: e.category, given: e.given, corrected: e.corrected, explanation: e.explanation, turn: e.turn })), ...rp].slice(0, 20);
        report.strengths = out.strengths;
        report.priorities = out.priorities;
        report.ai = true;
        report.levelShown = out.levelShown;
      } catch (err) {
        if (!(err instanceof AiError)) throw err;
        notes.push(err.message);
      }
    } else notes.push("Limite giornaliero di richieste AI raggiunto: valutazione solo automatica.");
  }

  const score = speakingScore(report.criteria) ?? 0;
  const lang = task.languageCode;
  const row = await db.transaction(async (tx) => {
    const [updated] = await tx.update(s.speakingSessions).set({ status: "done", report, score, completedAt: new Date() }).where(eq(s.speakingSessions.id, session.id)).returning();
    for (const e of report.errors) {
      const type = ERROR_TYPE[e.category] ?? "grammar";
      await recordError(tx, user.id, lang, type, [`${lang}.speaking.${e.category}`], { given: e.given, expected: e.corrected ?? "" });
    }
    const topicScores: [string, number | null][] = [
      [`${lang}.speaking.fluency`, report.criteria.fluency.score],
      [`${lang}.speaking.pronunciation`, report.criteria.pronunciation.score],
      [`${lang}.speaking.grammar`, report.criteria.grammar.score],
      [`${lang}.speaking.vocabulary`, report.criteria.vocabulary.score],
    ];
    for (const [topic, sc] of topicScores) if (sc !== null) await updateTopics(tx, user.id, lang, [topic], sc);
    for (const w of report.unclearWords.slice(0, 5)) await recordError(tx, user.id, lang, "pronunciation", [`${lang}.speaking.pronunciation`], { given: w, expected: w });
    await updateSkill(tx, user.id, lang, "speaking", score);
    // Words read aloud from a given text are not the learner's own production.
    if (task.kind !== "read_aloud") await trackWords(tx, user.id, lang, "use", turns.map((t) => t.transcript));
    // In an exam the section as a whole is the evidence (recorded by the Examination Center).
    if (session.mode === "lab")
      await recordEvidence(tx, user.id, lang, { skill: "speaking", cefr: task.cefr, score, weight: report.ai ? EVIDENCE_WEIGHT.production : EVIDENCE_WEIGHT.productionProvisional, source: "speaking", refId: session.id });
    await addActivity(tx, user.id, user.timezone, { xp: session.mode === "lab" ? XP_SPEAKING : 0 });
    return updated!;
  });
  if (session.mode === "lab") await syncCourseLevel(db, user.id, lang);
  return { session: await publicSession(db, row, task), modelAnswer: session.mode === "lab" ? (task.data.modelAnswer ?? null) : null, notes };
}

/** Recent results for the Speaking Studio overview. */
export async function speakingAnalysis(db: DB, user: User, languageCode: string) {
  const rows = await db
    .select({ report: s.speakingSessions.report, score: s.speakingSessions.score, completedAt: s.speakingSessions.completedAt })
    .from(s.speakingSessions)
    .where(and(eq(s.speakingSessions.userId, user.id), eq(s.speakingSessions.languageCode, languageCode), eq(s.speakingSessions.status, "done")))
    .orderBy(desc(s.speakingSessions.completedAt))
    .limit(30);
  const mean = (k: keyof SpeakingReport["criteria"]) => {
    const xs = rows.map((r) => r.report?.criteria[k].score).filter((x): x is number => typeof x === "number");
    return xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  };
  const byCategory: Record<string, number> = {};
  for (const r of rows) for (const e of r.report?.errors ?? []) byCategory[e.category] = (byCategory[e.category] ?? 0) + 1;
  return {
    sessions: rows.length,
    speakingTime: round(rows.reduce((a, r) => a + (r.report?.measures.speakingTime ?? 0), 0) / 60, 1),
    criteria: { grammar: mean("grammar"), vocabulary: mean("vocabulary"), fluency: mean("fluency"), coherence: mean("coherence"), pronunciation: mean("pronunciation"), appropriateness: mean("appropriateness") },
    errors: Object.entries(byCategory)
      .map(([category, n]) => ({ category, label: CATEGORY_LABELS[category as WritingErrorCategory] ?? category, n }))
      .sort((a, b) => b.n - a.n),
    scores: rows.filter((r) => r.score !== null).map((r) => ({ at: r.completedAt, score: r.score! })).reverse(),
  };
}
