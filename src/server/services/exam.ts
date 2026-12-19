/**
 * Examination Center: CEFR-style mock exams, A1 to C2, with four sections (reading, listening,
 * writing, speaking), modelled on the structure of the official certifications without
 * presenting itself as one.
 *
 * - An exam is composed when it starts, from the published pools of each lab at the chosen level,
 *   preferring material the learner has not met yet. The plan is fixed for the whole attempt.
 * - Each section has a time limit, enforced on the server: the clock starts when the section is
 *   opened, answers saved after the deadline (plus a short grace) are refused, and a late
 *   submission counts only what was saved in time.
 * - Reading and listening are answered without feedback; they are corrected when the section is
 *   submitted, with the same engine as the labs. The recording can be played twice.
 * - Writing and speaking go through the Writing Lab and Speaking Studio services in exam mode
 *   (no checks while writing, no model answers). Without the AI their content criteria are not
 *   assessed, and the section score is marked provisional.
 * - Pass: at least 60% in every section and overall. A section that cannot be assessed (no
 *   checker and no AI on the server) leaves the outcome undetermined, never passed by default.
 */
import { and, desc, eq } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr, ExamSection, ExamSectionState } from "@/server/db/schema";
import { CEFR_ORDER } from "@/content/cefr";
import { describeAnswer, evaluate } from "@/server/engine/evaluate";
import { decodeAnswer, toPublic, type PublicExercise } from "@/server/engine/public-view";
import { getTutorProvider } from "@/server/ai";
import { CATEGORY_LABELS, grammarCheckerConfigured } from "@/server/language/grammar";
import { textMetrics } from "@/server/language/text-metrics";
import { KIND_LABEL } from "@/lib/listening-labels";
import { SPEAKING_CRITERION_LABEL, type SpeakingCriterionKey } from "@/lib/writing-labels";
import { EXAM_GRACE_SEC, isOverTime, sectionDeadline } from "./exam-time";
import { syncCourseLevel } from "./level";
import { addActivity, EVIDENCE_WEIGHT, recordError, recordEvidence, updateSkill } from "./learner-model";
import { getEnrollment, getLanguage, LearningError } from "./learning";
import { finishSpeakingSession, speakingServices, startSpeakingSession, turnCount } from "./speaking";
import { submitWriting } from "./writing";

type User = typeof s.users.$inferSelect;

export const EXAM_THRESHOLD = 0.6;
export const EXAM_SECTIONS: ExamSection[] = ["reading", "listening", "writing", "speaking"];
export const EXAM_LEVELS = CEFR_ORDER.filter((l) => l !== "A0") as Exclude<Cefr, "A0">[];
const MAX_PLAYS = 2;
const READING_MINUTES: Record<Exclude<Cefr, "A0">, number> = {
  A1: 15,
  A2: 20,
  B1: 25,
  B2: 30,
  C1: 35,
  C2: 40,
};
/** Speaking kinds used in exams, best first: role-plays need the AI, so they are the last resort. */
const SPEAKING_PREFERENCE = ["answer", "describe", "argue", "monologue", "read_aloud", "roleplay"] as const;

const seedOf = (attemptId: string, id: string) => `exam:${attemptId}:${id}`;
const loc = (t: Record<string, string>, nl: string) => t[nl] ?? t.it ?? "";
const round = (x: number) => Math.round(x * 100) / 100;

async function requireEnrollment(db: DB, user: User, languageCode: string) {
  const e = await getEnrollment(db, user.id, languageCode);
  if (!e) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  return e;
}

/* ───────────── Composition ───────────── */

/** Picks the first item the learner has not used, else the least recently used. */
function pick<T extends { id: string }>(items: T[], used: Map<string, number>): T | null {
  if (items.length === 0) return null;
  return [...items].sort((a, b) => (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0))[0]!;
}

async function pools(db: DB, user: User, languageCode: string, level: Cefr) {
  const [readings, listenings, writing, speaking] = await Promise.all([
    db
      .select({ id: s.readings.id, wordCount: s.readings.wordCount })
      .from(s.readings)
      .where(and(eq(s.readings.languageCode, languageCode), eq(s.readings.cefr, level)))
      .orderBy(s.readings.position),
    db
      .select({
        id: s.listenings.id,
        media: s.listenings.media,
        tasks: s.listenings.tasks,
      })
      .from(s.listenings)
      .where(and(eq(s.listenings.languageCode, languageCode), eq(s.listenings.cefr, level)))
      .orderBy(s.listenings.position),
    db
      .select()
      .from(s.writingTasks)
      .where(and(eq(s.writingTasks.languageCode, languageCode), eq(s.writingTasks.cefr, level)))
      .orderBy(s.writingTasks.position),
    db
      .select()
      .from(s.speakingTasks)
      .where(and(eq(s.speakingTasks.languageCode, languageCode), eq(s.speakingTasks.cefr, level)))
      .orderBy(s.speakingTasks.position),
  ]);
  // What the learner has already met (lab use and earlier exams), with a timestamp for "least recent".
  const used = new Map<string, number>();
  const mark = (id: string, at: Date | null | undefined) => used.set(id, Math.max(used.get(id) ?? 0, at ? at.getTime() : 1));
  const [rp, lp, ws, ss, past] = await Promise.all([
    db
      .select({
        id: s.readingProgress.readingId,
        at: s.readingProgress.updatedAt,
      })
      .from(s.readingProgress)
      .where(eq(s.readingProgress.userId, user.id)),
    db
      .select({
        id: s.listeningProgress.listeningId,
        at: s.listeningProgress.updatedAt,
      })
      .from(s.listeningProgress)
      .where(eq(s.listeningProgress.userId, user.id)),
    db
      .select({
        id: s.writingSubmissions.taskId,
        at: s.writingSubmissions.updatedAt,
      })
      .from(s.writingSubmissions)
      .where(eq(s.writingSubmissions.userId, user.id)),
    db
      .select({
        id: s.speakingSessions.taskId,
        at: s.speakingSessions.startedAt,
      })
      .from(s.speakingSessions)
      .where(eq(s.speakingSessions.userId, user.id)),
    db
      .select({ plan: s.examAttempts.plan, at: s.examAttempts.startedAt })
      .from(s.examAttempts)
      .where(and(eq(s.examAttempts.userId, user.id), eq(s.examAttempts.languageCode, languageCode))),
  ]);
  for (const r of [...rp, ...lp, ...ws, ...ss]) mark(r.id, r.at);
  for (const p of past) for (const id of [p.plan.reading.readingId, p.plan.listening.listeningId, p.plan.writing.taskId, p.plan.speaking.taskId]) mark(id, p.at);
  const ai = getTutorProvider() !== null;
  const speakingOk = speaking.filter((t) => ai || t.kind !== "roleplay");
  const bestKind = SPEAKING_PREFERENCE.find((k) => speakingOk.some((t) => t.kind === k));
  return {
    reading: pick(readings, used),
    listening: pick(listenings, used),
    writing: pick(writing, used),
    speaking: bestKind
      ? pick(
          speakingOk.filter((t) => t.kind === bestKind),
          used,
        )
      : null,
  };
}

function speakingLimit(t: s.SpeakingTaskRow): number {
  const d = t.data;
  const turns = d.kind === "roleplay" ? 8 : turnCount(d);
  return d.prepSeconds + turns * (d.speakSeconds + (d.kind === "answer" ? d.prepSeconds : 0) + 20) + 240;
}

/** Levels that can be examined (every section has material) and the learner's exam history. */
export async function examOverview(db: DB, user: User, languageCode: string) {
  const enrollment = await requireEnrollment(db, user, languageCode);
  const levels = [];
  for (const level of EXAM_LEVELS) {
    const p = await pools(db, user, languageCode, level);
    levels.push({
      level,
      available: Boolean(p.reading && p.listening && p.writing && p.speaking),
    });
  }
  const attempts = await db
    .select()
    .from(s.examAttempts)
    .where(and(eq(s.examAttempts.userId, user.id), eq(s.examAttempts.languageCode, languageCode)))
    .orderBy(desc(s.examAttempts.startedAt))
    .limit(30);
  const active = attempts.find((a) => a.status === "active") ?? null;
  return {
    estimatedLevel: enrollment.estimatedLevel,
    levels,
    active: active
      ? {
          id: active.id,
          level: active.level,
          startedAt: active.startedAt,
          done: EXAM_SECTIONS.filter((x) => active.sections[x].submittedAt).length,
        }
      : null,
    history: attempts
      .filter((a) => a.status === "done")
      .map((a) => ({
        id: a.id,
        level: a.level,
        score: a.score,
        passed: a.passed,
        completedAt: a.completedAt,
        sections: a.result?.sections ?? null,
      })),
    services: { ...speakingServices() },
    threshold: EXAM_THRESHOLD,
  };
}

export async function startExam(db: DB, user: User, languageCode: string, level: Cefr) {
  await requireEnrollment(db, user, languageCode);
  if (!EXAM_LEVELS.includes(level as Exclude<Cefr, "A0">)) throw new LearningError("invalid", "Livello d'esame non valido.");
  const active = await db.query.examAttempts.findFirst({
    where: and(eq(s.examAttempts.userId, user.id), eq(s.examAttempts.languageCode, languageCode), eq(s.examAttempts.status, "active")),
  });
  if (active) throw new LearningError("invalid", "Hai già un esame in corso in questa lingua: completalo o abbandonalo prima di iniziarne un altro.");
  const p = await pools(db, user, languageCode, level);
  if (!p.reading || !p.listening || !p.writing || !p.speaking) throw new LearningError("invalid", `Per il livello ${level} mancano ancora i materiali di una sezione.`);
  const plan: s.ExamPlan = {
    reading: {
      readingId: p.reading.id,
      limitSec: READING_MINUTES[level as Exclude<Cefr, "A0">] * 60,
    },
    listening: {
      listeningId: p.listening.id,
      limitSec: Math.ceil(((p.listening.media.durationMs / 1000) * MAX_PLAYS + 90 * p.listening.tasks.length + 120) / 60) * 60,
      maxPlays: MAX_PLAYS,
    },
    writing: { taskId: p.writing.id, limitSec: p.writing.data.minutes * 60 },
    speaking: {
      taskId: p.speaking.id,
      limitSec: Math.ceil(speakingLimit(p.speaking) / 60) * 60,
    },
  };
  const empty = (): ExamSectionState => ({
    startedAt: null,
    submittedAt: null,
    score: null,
  });
  const [row] = await db
    .insert(s.examAttempts)
    .values({
      userId: user.id,
      languageCode,
      level,
      plan,
      sections: {
        reading: { ...empty(), answers: {} },
        listening: { ...empty(), answers: {}, plays: 0 },
        writing: { ...empty(), draft: "" },
        speaking: empty(),
      },
    })
    .returning();
  return { id: row!.id };
}

async function ownedAttempt(db: DB, user: User, attemptId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) throw new LearningError("not_found", "Esame non trovato.");
  const a = await db.query.examAttempts.findFirst({
    where: and(eq(s.examAttempts.id, attemptId), eq(s.examAttempts.userId, user.id)),
  });
  if (!a) throw new LearningError("not_found", "Esame non trovato.");
  return a;
}

function openAttempt(a: s.ExamAttemptRow) {
  if (a.status !== "active") throw new LearningError("invalid", "Questo esame è concluso.");
}

function sectionView(a: s.ExamAttemptRow, x: ExamSection) {
  const st = a.sections[x];
  const deadline = sectionDeadline(a, x);
  return {
    startedAt: st.startedAt,
    submittedAt: st.submittedAt,
    deadline: deadline ? new Date(deadline).toISOString() : null,
    limitSec: a.plan[x].limitSec,
    score: st.score,
    provisional: st.provisional ?? false,
    overtime: st.overtime ?? false,
    note: st.note ?? null,
  };
}

/** The exam with the state of every section (no content: each section is opened on its own). */
export async function getExam(db: DB, user: User, attemptId: string) {
  const a = await ownedAttempt(db, user, attemptId);
  const lang = (await getLanguage(db, a.languageCode))!;
  return {
    id: a.id,
    languageCode: a.languageCode,
    languageName: lang.name.it,
    level: a.level,
    status: a.status,
    startedAt: a.startedAt,
    completedAt: a.completedAt,
    sections: Object.fromEntries(EXAM_SECTIONS.map((x) => [x, sectionView(a, x)])) as Record<ExamSection, ReturnType<typeof sectionView>>,
    result: a.result,
    score: a.score,
    passed: a.passed,
    threshold: EXAM_THRESHOLD,
    now: new Date().toISOString(),
  };
}

async function saveSections(db: DB, a: s.ExamAttemptRow, sections: s.ExamAttemptRow["sections"]) {
  await db.update(s.examAttempts).set({ sections }).where(eq(s.examAttempts.id, a.id));
  a.sections = sections;
}

/**
 * Opens a section (its clock starts the first time) and returns what the learner needs for it,
 * never the solutions.
 */
export async function openSection(db: DB, user: User, attemptId: string, section: ExamSection) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  if (!EXAM_SECTIONS.includes(section)) throw new LearningError("invalid", "Sezione non valida.");
  const st = a.sections[section];
  if (st.submittedAt) throw new LearningError("invalid", "Hai già consegnato questa sezione.");
  if (!st.startedAt)
    await saveSections(db, a, {
      ...a.sections,
      [section]: { ...st, startedAt: new Date().toISOString() },
    });
  const nl = user.nativeLanguage;
  const lang = (await getLanguage(db, a.languageCode))!;
  const language = {
    code: lang.code,
    name: lang.name.it,
    locale: lang.config.speech.locale,
    keyboard: lang.config.orthography.keyboard,
  };
  const view = sectionView(a, section);

  if (section === "reading") {
    const r = (await db.query.readings.findFirst({
      where: eq(s.readings.id, a.plan.reading.readingId),
    }))!;
    return {
      section,
      view,
      language,
      reading: {
        title: r.title,
        genre: r.genre,
        paragraphs: r.paragraphs.map((p) => p.text),
        wordCount: r.wordCount,
      },
      questions: r.questions.map((q) => ({
        id: q.id,
        view: toPublic(q.payload, seedOf(a.id, q.id), nl) as PublicExercise,
      })),
      answers: a.sections.reading.answers ?? {},
    };
  }
  if (section === "listening") {
    const l = (await db.query.listenings.findFirst({
      where: eq(s.listenings.id, a.plan.listening.listeningId),
    }))!;
    return {
      section,
      view,
      language,
      listening: {
        title: l.title,
        situation: loc(l.situation, nl),
        speakers: l.speakers.map((sp) => sp.name),
        file: l.media.file,
        durationMs: l.media.durationMs,
      },
      maxPlays: a.plan.listening.maxPlays,
      plays: a.sections.listening.plays ?? 0,
      questions: l.tasks.map((t) => {
        const v = toPublic(t.payload, seedOf(a.id, t.id), nl) as PublicExercise;
        const out =
          v.type === "dictation" && t.line !== null
            ? {
                ...v,
                audio: "",
                clip: {
                  src: l.media.file,
                  start: l.media.lines[t.line]![0],
                  end: l.media.lines[t.line]![1],
                },
              }
            : v;
        return { id: t.id, kind: t.kind, view: out as PublicExercise };
      }),
      answers: a.sections.listening.answers ?? {},
    };
  }
  if (section === "writing") {
    const t = (await db.query.writingTasks.findFirst({
      where: eq(s.writingTasks.id, a.plan.writing.taskId),
    }))!;
    const d = t.data;
    return {
      section,
      view,
      language,
      task: {
        title: d.title.it,
        genre: d.genre,
        register: d.register,
        prompt: d.prompt,
        promptTranslation: d.promptTranslation.it,
        points: d.points,
        words: d.words,
        sourceText: d.sourceText ?? null,
      },
      draft: a.sections.writing.draft ?? "",
      services: {
        grammar: grammarCheckerConfigured(),
        ai: getTutorProvider() !== null,
      },
    };
  }
  const t = (await db.query.speakingTasks.findFirst({
    where: eq(s.speakingTasks.id, a.plan.speaking.taskId),
  }))!;
  const session = await startSpeakingSession(db, user, t.id, {
    mode: "exam",
    examAttemptId: a.id,
  });
  if (a.sections.speaking.sessionId !== session.id)
    await saveSections(db, a, {
      ...a.sections,
      speaking: { ...a.sections.speaking, sessionId: session.id },
    });
  const { modelAnswer: _m, usefulLanguage: _u, ...task } = t.data;
  void _m;
  void _u;
  return {
    section,
    view: sectionView(a, "speaking"),
    language,
    task,
    media: t.media,
    session,
    services: speakingServices(),
  };
}

/** Autosave of reading / listening answers (refused after the deadline). */
export async function saveExamAnswers(db: DB, user: User, attemptId: string, section: "reading" | "listening", answers: Record<string, unknown>) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  const st = a.sections[section];
  if (!st.startedAt || st.submittedAt) throw new LearningError("invalid", "La sezione non è aperta.");
  if (isOverTime(a, section)) throw new LearningError("invalid", "Il tempo è scaduto: le risposte salvate prima della scadenza restano valide.");
  const ids = new Set(
    section === "reading"
      ? ((
          await db.query.readings.findFirst({
            where: eq(s.readings.id, a.plan.reading.readingId),
          })
        )?.questions.map((q) => q.id) ?? [])
      : ((
          await db.query.listenings.findFirst({
            where: eq(s.listenings.id, a.plan.listening.listeningId),
          })
        )?.tasks.map((t) => t.id) ?? []),
  );
  const clean = Object.fromEntries(Object.entries(answers).filter(([k]) => ids.has(k)));
  if (JSON.stringify(clean).length > 20_000) throw new LearningError("invalid", "Risposte troppo lunghe.");
  await saveSections(db, a, {
    ...a.sections,
    [section]: { ...st, answers: { ...(st.answers ?? {}), ...clean } },
  });
  return { saved: true };
}

/** One play of the listening recording: at most MAX_PLAYS. */
export async function recordExamPlay(db: DB, user: User, attemptId: string) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  const st = a.sections.listening;
  if (!st.startedAt || st.submittedAt) throw new LearningError("invalid", "La sezione non è aperta.");
  const plays = st.plays ?? 0;
  if (plays >= a.plan.listening.maxPlays) throw new LearningError("invalid", `In questa prova la registrazione si ascolta al massimo ${a.plan.listening.maxPlays} volte.`);
  await saveSections(db, a, {
    ...a.sections,
    listening: { ...st, plays: plays + 1 },
  });
  return { plays: plays + 1, maxPlays: a.plan.listening.maxPlays };
}

export async function saveExamWriting(db: DB, user: User, attemptId: string, text: string) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  const st = a.sections.writing;
  if (!st.startedAt || st.submittedAt) throw new LearningError("invalid", "La sezione non è aperta.");
  if (isOverTime(a, "writing")) throw new LearningError("invalid", "Il tempo è scaduto: vale il testo salvato prima della scadenza.");
  if (text.length > 6000) throw new LearningError("invalid", "Il testo può avere al massimo 6000 caratteri.");
  await saveSections(db, a, { ...a.sections, writing: { ...st, draft: text } });
  return { saved: true };
}

/* ───────────── Submission and scoring ───────────── */

async function gradeQuestions(
  db: DB,
  user: User,
  a: s.ExamAttemptRow,
  skill: "reading" | "listening",
  questions: {
    id: string;
    kind: string;
    payload: Parameters<typeof evaluate>[0];
    topics: string[];
  }[],
  answers: Record<string, unknown>,
) {
  const lang = (await getLanguage(db, a.languageCode))!;
  const ctx = {
    nativeLanguage: user.nativeLanguage,
    usesSpaces: lang.config.script.usesSpaces,
    diacritics: lang.config.orthography.diacritics,
    extraIgnoredChars: lang.config.orthography.extraIgnoredChars,
    skill,
  };
  const items: NonNullable<ExamSectionState["items"]> = [];
  const errors: {
    type: NonNullable<ReturnType<typeof evaluate>["errorType"]>;
    topics: string[];
    given: string;
    expected: string;
  }[] = [];
  for (const q of questions) {
    const given = answers[q.id];
    if (given === undefined || given === null) {
      // Unanswered: worth zero, with the expected answer for the review.
      let expected: string | null = null;
      try {
        expected = evaluate(q.payload, { dontKnow: true }, ctx).expected;
      } catch {
        expected = null;
      }
      items.push({ id: q.id, kind: q.kind, score: 0, expected, answered: false });
      continue;
    }
    try {
      const decoded = decodeAnswer(q.payload, seedOf(a.id, q.id), given);
      const r = evaluate(q.payload, decoded, ctx);
      items.push({
        id: q.id,
        kind: q.kind,
        score: r.score,
        expected: r.verdict === "correct" ? null : r.expected,
        answered: true,
      });
      if (r.errorType)
        errors.push({
          type: r.errorType,
          topics: q.topics,
          given: describeAnswer(q.payload, decoded, ctx),
          expected: r.expected,
        });
    } catch {
      items.push({ id: q.id, kind: q.kind, score: 0, expected: null });
    }
  }
  const score = items.length ? round(items.reduce((x, i) => x + i.score, 0) / items.length) : 0;
  await db.transaction(async (tx) => {
    for (const i of items) await updateSkill(tx, user.id, a.languageCode, skill, i.score);
    for (const e of errors)
      await recordError(tx, user.id, a.languageCode, e.type, e.topics, {
        given: e.given,
        expected: e.expected,
      });
    await addActivity(tx, user.id, user.timezone, {
      exercises: items.length,
      correct: items.filter((i) => i.score >= 1).length,
    });
  });
  return { score, items };
}

/**
 * Submits a section. Reading/listening: the answers sent now count only if the deadline has not
 * passed; otherwise only the answers autosaved in time are graded.
 */
export async function submitSection(db: DB, user: User, attemptId: string, section: ExamSection, body: { answers?: Record<string, unknown>; text?: string } = {}) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  const st = a.sections[section];
  if (!st.startedAt) throw new LearningError("invalid", "Apri la sezione prima di consegnarla.");
  if (st.submittedAt) throw new LearningError("invalid", "Hai già consegnato questa sezione.");
  const overtime = isOverTime(a, section);
  const now = new Date().toISOString();
  let next: ExamSectionState;

  if (section === "reading" || section === "listening") {
    const answers = {
      ...(st.answers ?? {}),
      ...(overtime ? {} : (body.answers ?? {})),
    };
    let graded;
    if (section === "reading") {
      const r = (await db.query.readings.findFirst({
        where: eq(s.readings.id, a.plan.reading.readingId),
      }))!;
      graded = await gradeQuestions(
        db,
        user,
        a,
        "reading",
        r.questions.map((q) => ({
          id: q.id,
          kind: q.payload.type,
          payload: q.payload,
          topics: q.topics,
        })),
        answers,
      );
    } else {
      const l = (await db.query.listenings.findFirst({
        where: eq(s.listenings.id, a.plan.listening.listeningId),
      }))!;
      graded = await gradeQuestions(
        db,
        user,
        a,
        "listening",
        l.tasks.map((t) => ({
          id: t.id,
          kind: t.kind,
          payload: t.payload,
          topics: t.topics,
        })),
        answers,
      );
    }
    next = {
      ...st,
      answers,
      submittedAt: now,
      score: graded.score,
      items: graded.items,
      overtime,
    };
  } else if (section === "writing") {
    const text = (overtime ? st.draft : (body.text ?? st.draft)) ?? "";
    const words = textMetrics(text, a.languageCode).words;
    const ai = getTutorProvider();
    if (words < 3)
      next = {
        ...st,
        draft: text,
        submittedAt: now,
        score: 0,
        overtime,
        note: "Testo assente o troppo breve: la sezione vale zero.",
      };
    else if (!grammarCheckerConfigured() && !ai)
      next = {
        ...st,
        draft: text,
        submittedAt: now,
        score: null,
        overtime,
        note: "Su questo server non sono configurati né il correttore né l'AI: la prova scritta non può essere valutata.",
      };
    else {
      const out = await submitWriting(db, user, a.plan.writing.taskId, text, {
        mode: "exam",
        examAttemptId: a.id,
        provider: ai,
      });
      const review = out.submission.review!;
      // Length matters in an exam: far below the minimum loses up to half the score.
      const t = (await db.query.writingTasks.findFirst({
        where: eq(s.writingTasks.id, a.plan.writing.taskId),
      }))!;
      const short = words < t.data.words.min ? Math.max(0.5, words / t.data.words.min) : 1;
      next = {
        ...st,
        draft: text,
        submittedAt: now,
        submissionId: out.submission.id,
        score: round((out.submission.score ?? 0) * short),
        provisional: !review.ai,
        overtime,
        note: [short < 1 ? `Testo sotto il minimo di ${t.data.words.min} parole: punteggio ridotto.` : null, ...out.notes].filter(Boolean).join(" ") || null,
      };
    }
  } else {
    const sid = st.sessionId;
    const session = sid
      ? await db.query.speakingSessions.findFirst({
          where: eq(s.speakingSessions.id, sid),
        })
      : null;
    const turns = session ? await db.select({ id: s.speakingTurns.id }).from(s.speakingTurns).where(eq(s.speakingTurns.sessionId, session.id)) : [];
    if (!session || turns.length === 0)
      next = {
        ...st,
        submittedAt: now,
        score: 0,
        overtime,
        note: "Nessuna risposta registrata: la sezione vale zero.",
      };
    else {
      const out =
        session.status === "done"
          ? null
          : await finishSpeakingSession(db, user, session.id, {
              fromExam: true,
            });
      const report = out?.session.report ?? session.report!;
      const score = out?.session.score ?? session.score ?? 0;
      next = {
        ...st,
        submittedAt: now,
        score: round(score),
        provisional: !report.ai,
        overtime,
        note: out?.notes.join(" ") || null,
      };
    }
  }

  const sections = { ...a.sections, [section]: next };
  // The section, timed and unaided, is strong evidence for the dynamic level estimate.
  if (next.score !== null && next.score !== undefined)
    await recordEvidence(db, user.id, a.languageCode, {
      skill: section,
      cefr: a.level,
      score: next.score,
      weight: next.provisional ? EVIDENCE_WEIGHT.examSectionProvisional : EVIDENCE_WEIGHT.examSection,
      source: "exam",
      refId: a.id,
    });
  await saveSections(db, a, sections);
  if (EXAM_SECTIONS.every((x) => sections[x].submittedAt)) await finalize(db, a);
  await syncCourseLevel(db, user.id, a.languageCode);
  return getExam(db, user, a.id);
}

async function finalize(db: DB, a: s.ExamAttemptRow) {
  const secs = a.sections;
  const sectionResult = (x: ExamSection) => ({
    score: secs[x].score,
    passed: secs[x].score === null ? null : secs[x].score! >= EXAM_THRESHOLD,
    provisional: secs[x].provisional ?? false,
  });
  const sections = Object.fromEntries(EXAM_SECTIONS.map((x) => [x, sectionResult(x)])) as s.ExamResult["sections"];
  const scores = EXAM_SECTIONS.map((x) => secs[x].score);
  const overall = scores.every((x) => x !== null) ? round(scores.reduce<number>((acc, x) => acc + x!, 0) / 4) : null;
  const passed = overall === null ? null : overall >= EXAM_THRESHOLD && EXAM_SECTIONS.every((x) => sections[x].passed);

  const weaknesses: s.ExamResult["weaknesses"] = [];
  const levelsShown: s.ExamResult["levelsShown"] = {};
  const SECTION_LABEL: Record<ExamSection, string> = {
    reading: "Comprensione scritta",
    listening: "Comprensione orale",
    writing: "Produzione scritta",
    speaking: "Produzione orale",
  };
  for (const x of EXAM_SECTIONS)
    if (sections[x].passed === false)
      weaknesses.push({
        section: x,
        label: "Sotto la soglia",
        detail: `${Math.round((secs[x].score ?? 0) * 100)}% contro il ${Math.round(EXAM_THRESHOLD * 100)}% richiesto.`,
      });
  // Listening: by kind of task (reading has one kind, already covered by its section score).
  for (const x of ["listening"] as const) {
    const byKind = new Map<string, { n: number; sum: number }>();
    for (const i of secs[x].items ?? []) {
      const k = byKind.get(i.kind) ?? { n: 0, sum: 0 };
      byKind.set(i.kind, { n: k.n + 1, sum: k.sum + i.score });
    }
    for (const [kind, k] of byKind) {
      if (k.sum / k.n < EXAM_THRESHOLD) {
        const label = KIND_LABEL[kind as keyof typeof KIND_LABEL] ?? kind;
        weaknesses.push({
          section: x,
          label,
          detail: `${Math.round(k.sum * 10) / 10} ${Math.round(k.sum * 10) / 10 === 1 ? "punto" : "punti"} su ${k.n}.`,
        });
      }
    }
  }
  if (secs.writing.submissionId) {
    const sub = await db.query.writingSubmissions.findFirst({
      where: eq(s.writingSubmissions.id, secs.writing.submissionId),
    });
    const r = sub?.review;
    if (r?.levelShown) levelsShown.writing = r.levelShown;
    for (const p of r?.priorities.slice(0, 2) ?? []) weaknesses.push({ section: "writing", label: "Scrittura", detail: p });
    if (r && !r.ai) {
      const counts = new Map<string, number>();
      for (const i of sub!.issues) counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
      const top = [...counts].sort((x, y) => y[1] - x[1])[0];
      if (top)
        weaknesses.push({
          section: "writing",
          label: "Errori nel testo",
          detail: `Categoria più frequente: ${CATEGORY_LABELS[top[0] as keyof typeof CATEGORY_LABELS] ?? top[0]} (${top[1]}).`,
        });
    }
  }
  if (secs.speaking.sessionId) {
    const sess = await db.query.speakingSessions.findFirst({
      where: eq(s.speakingSessions.id, secs.speaking.sessionId),
    });
    const r = sess?.report;
    if (r?.levelShown) levelsShown.speaking = r.levelShown;
    if (r?.priorities.length) for (const p of r.priorities.slice(0, 2)) weaknesses.push({ section: "speaking", label: "Parlato", detail: p });
    else if (r) {
      const low = (Object.entries(r.criteria) as [SpeakingCriterionKey, { score: number | null }][]).filter(([, c]) => c.score !== null && c.score < EXAM_THRESHOLD);
      for (const [k, c] of low)
        weaknesses.push({
          section: "speaking",
          label: SPEAKING_CRITERION_LABEL[k],
          detail: `${Math.round(c.score! * 100)}%.`,
        });
    }
  }

  const result: s.ExamResult = {
    sections,
    overall,
    passed,
    threshold: EXAM_THRESHOLD,
    weaknesses,
    levelsShown,
  };
  await db
    .update(s.examAttempts)
    .set({
      status: "done",
      result,
      score: overall,
      passed,
      completedAt: new Date(),
    })
    .where(eq(s.examAttempts.id, a.id));
}

export async function abandonExam(db: DB, user: User, attemptId: string) {
  const a = await ownedAttempt(db, user, attemptId);
  openAttempt(a);
  await db.update(s.examAttempts).set({ status: "abandoned", completedAt: new Date() }).where(eq(s.examAttempts.id, a.id));
  if (a.sections.speaking.sessionId)
    await db
      .update(s.speakingSessions)
      .set({ status: "done" })
      .where(and(eq(s.speakingSessions.id, a.sections.speaking.sessionId), eq(s.speakingSessions.status, "active")));
  return { abandoned: true };
}

/** Review of a finished exam: per question correct answers, the writing review and the speaking report. */
export async function examReview(db: DB, user: User, attemptId: string) {
  const a = await ownedAttempt(db, user, attemptId);
  if (a.status !== "done") throw new LearningError("invalid", "L'esame non è ancora concluso.");
  const [writing, speaking] = await Promise.all([
    a.sections.writing.submissionId
      ? db.query.writingSubmissions.findFirst({
          where: eq(s.writingSubmissions.id, a.sections.writing.submissionId),
        })
      : null,
    a.sections.speaking.sessionId
      ? db.query.speakingSessions.findFirst({
          where: eq(s.speakingSessions.id, a.sections.speaking.sessionId),
        })
      : null,
  ]);
  const speakingTurns = speaking
    ? await db
        .select({
          index: s.speakingTurns.index,
          prompt: s.speakingTurns.prompt,
          transcript: s.speakingTurns.transcript,
        })
        .from(s.speakingTurns)
        .where(eq(s.speakingTurns.sessionId, speaking.id))
    : [];
  return {
    exam: await getExam(db, user, a.id),
    reading: { items: a.sections.reading.items ?? [] },
    listening: { items: a.sections.listening.items ?? [] },
    writing: writing
      ? {
          text: writing.text,
          review: writing.review,
          issues: writing.issues.map((i) => ({
            fragment: i.fragment,
            category: CATEGORY_LABELS[i.category as keyof typeof CATEGORY_LABELS] ?? i.category,
            correction: i.correction,
            explanation: i.explanation,
          })),
        }
      : null,
    speaking: speaking
      ? {
          report: speaking.report,
          turns: speakingTurns.sort((x, y) => x.index - y.index),
        }
      : null,
    graceSec: EXAM_GRACE_SEC,
  };
}
