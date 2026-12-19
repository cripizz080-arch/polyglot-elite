/**
 * Course progression, lesson sessions and answer checking.
 *
 * Mastery-based progression: lessons unlock sequentially and a lesson only counts as
 * completed when the first-try score reaches its pass threshold. Wrong answers are
 * re-queued in the same session (retries are recorded but do not change the score).
 */
import { and, arrayOverlaps, asc, eq, inArray, sql, desc } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr, Skill } from "@/server/db/schema";
import { describeAnswer, evaluate, type EvaluationResult } from "@/server/engine/evaluate";
import { decodeAnswer, toPublic, type PublicExercise } from "@/server/engine/public-view";
import { newCard } from "@/server/engine/fsrs";
import { CEFR_ORDER, cefrIndex } from "@/content/cefr";
import type { LanguageConfig } from "@/content/types";
import { syncCourseLevel } from "./level";
import { addActivity, getStreak, recordError, unlock, updateSkill, recordEvidence, EVIDENCE_WEIGHT, updateTopics, getWeakTopics } from "./learner-model";

type User = typeof s.users.$inferSelect;

export class LearningError extends Error {
  constructor(
    public code: "not_found" | "forbidden" | "locked" | "invalid",
    message: string,
  ) {
    super(message);
  }
}

export const XP = { correct: 10, almost: 5, lessonPassed: 20, perfect: 10, review: 2 };

/* ───────────── Languages & enrolment ───────────── */

export async function listLanguages(db: DB) {
  return db.select().from(s.languages).orderBy(sql`case ${s.languages.status} when 'available' then 0 when 'beta' then 1 else 2 end`, s.languages.code);
}

export async function getLanguage(db: DB, code: string) {
  return db.query.languages.findFirst({ where: eq(s.languages.code, code) });
}

export async function enroll(db: DB, user: User, languageCode: string) {
  const lang = await getLanguage(db, languageCode);
  if (!lang) throw new LearningError("not_found", "Lingua non trovata.");
  if (lang.status === "planned") throw new LearningError("locked", "Il corso di questa lingua è ancora in preparazione.");
  await db.insert(s.enrollments).values({ userId: user.id, languageCode }).onConflictDoNothing();
  await db.update(s.users).set({ activeLanguage: languageCode }).where(eq(s.users.id, user.id));
  return db.query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, languageCode)) });
}

export async function getEnrollment(db: DB, userId: string, languageCode: string) {
  return db.query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, userId), eq(s.enrollments.languageCode, languageCode)) });
}

export async function listEnrollments(db: DB, userId: string) {
  return db
    .select({ enrollment: s.enrollments, language: s.languages })
    .from(s.enrollments)
    .innerJoin(s.languages, eq(s.languages.code, s.enrollments.languageCode))
    .where(eq(s.enrollments.userId, userId))
    .orderBy(desc(s.enrollments.createdAt));
}

/* ───────────── Course map ───────────── */

export type LessonStatus = "locked" | "available" | "in_progress" | "completed";

export interface CourseMapLesson {
  id: string;
  kind: "lesson" | "unit_test";
  title: string;
  position: number;
  courseOrder: number;
  estimatedMinutes: number;
  skills: Skill[];
  status: LessonStatus;
  bestScore: number | null;
  belowLevel: boolean;
}

export interface CourseMapLevel {
  id: string;
  cefr: Cefr;
  title: string;
  description: string;
  canDo: { skill: Skill; text: string }[];
  published: boolean;
  modules: { id: string; title: string; description: string; units: { id: string; title: string; goal: string; lessons: CourseMapLesson[] }[] }[];
  completion: number;
}

export async function getCourseMap(db: DB, userId: string, languageCode: string) {
  const enrollment = await getEnrollment(db, userId, languageCode);
  const estimated = enrollment?.estimatedLevel ?? "A0";
  const levels = await db.select().from(s.levels).where(eq(s.levels.languageCode, languageCode)).orderBy(asc(s.levels.position));
  const levelIds = levels.map((l) => l.id);
  const modules = levelIds.length ? await db.select().from(s.modules).where(inArray(s.modules.levelId, levelIds)).orderBy(asc(s.modules.position)) : [];
  const units = modules.length ? await db.select().from(s.units).where(inArray(s.units.moduleId, modules.map((m) => m.id))).orderBy(asc(s.units.position)) : [];
  const lessons = units.length ? await db.select().from(s.lessons).where(inArray(s.lessons.unitId, units.map((u) => u.id))).orderBy(asc(s.lessons.courseOrder)) : [];
  const progress = lessons.length
    ? await db.select().from(s.lessonProgress).where(and(eq(s.lessonProgress.userId, userId), inArray(s.lessonProgress.lessonId, lessons.map((l) => l.id))))
    : [];
  const prog = new Map(progress.map((p) => [p.lessonId, p]));

  const unitToLevel = new Map<string, Cefr>();
  for (const u of units) {
    const m = modules.find((x) => x.id === u.moduleId)!;
    unitToLevel.set(u.id, levels.find((l) => l.id === m.levelId)!.cefr);
  }

  // Sequential unlocking with placement shortcut.
  const status = new Map<string, LessonStatus>();
  let prevCompleted = true;
  let firstOfEstimatedSeen = false;
  for (const l of lessons) {
    const lc = unitToLevel.get(l.unitId)!;
    const p = prog.get(l.id);
    const below = cefrIndex(lc) < cefrIndex(estimated);
    const isFirstOfEstimated = !firstOfEstimatedSeen && cefrIndex(lc) >= cefrIndex(estimated);
    if (isFirstOfEstimated) firstOfEstimatedSeen = true;
    let st: LessonStatus;
    if (p?.status === "completed") st = "completed";
    else if (p?.status === "in_progress") st = "in_progress";
    else if (prevCompleted || below || isFirstOfEstimated) st = "available";
    else st = "locked";
    status.set(l.id, st);
    prevCompleted = st === "completed";
  }

  const map: CourseMapLevel[] = levels.map((lv) => {
    const mods = modules.filter((m) => m.levelId === lv.id);
    const levelLessons = lessons.filter((l) => unitToLevel.get(l.unitId) === lv.cefr);
    const done = levelLessons.filter((l) => status.get(l.id) === "completed").length;
    return {
      id: lv.id,
      cefr: lv.cefr,
      title: lv.title.it,
      description: lv.description.it,
      canDo: lv.canDo.map((c) => ({ skill: c.skill, text: c.text.it })),
      published: mods.length > 0,
      completion: levelLessons.length ? done / levelLessons.length : 0,
      modules: mods.map((m) => ({
        id: m.id,
        title: m.title.it,
        description: m.description.it,
        units: units
          .filter((u) => u.moduleId === m.id)
          .map((u) => ({
            id: u.id,
            title: u.title.it,
            goal: u.goal.it,
            lessons: lessons
              .filter((l) => l.unitId === u.id)
              .map((l) => ({
                id: l.id,
                kind: l.kind,
                title: l.title.it,
                position: l.position,
                courseOrder: l.courseOrder,
                estimatedMinutes: l.estimatedMinutes,
                skills: l.skills,
                status: status.get(l.id)!,
                bestScore: prog.get(l.id)?.bestScore ?? null,
                belowLevel: cefrIndex(lv.cefr) < cefrIndex(estimated),
              })),
          })),
      })),
    };
  });

  const flat = map.flatMap((lv) => lv.modules.flatMap((m) => m.units.flatMap((u) => u.lessons)));
  const next =
    flat.find((l) => !l.belowLevel && (l.status === "in_progress" || l.status === "available")) ??
    flat.find((l) => l.status === "in_progress" || l.status === "available") ??
    null;
  const total = flat.length;
  const completed = flat.filter((l) => l.status === "completed").length;
  return { levels: map, next, total, completed, estimatedLevel: enrollment?.estimatedLevel ?? null, enrollment };
}

/* ───────────── Lessons ───────────── */

export async function getLessonContext(db: DB, lessonId: string) {
  const rows = await db
    .select({ lesson: s.lessons, unit: s.units, module: s.modules, level: s.levels, language: s.languages })
    .from(s.lessons)
    .innerJoin(s.units, eq(s.units.id, s.lessons.unitId))
    .innerJoin(s.modules, eq(s.modules.id, s.units.moduleId))
    .innerJoin(s.levels, eq(s.levels.id, s.modules.levelId))
    .innerJoin(s.languages, eq(s.languages.code, s.levels.languageCode))
    .where(eq(s.lessons.id, lessonId))
    .limit(1);
  return rows[0] ?? null;
}

async function assertLessonAccessible(db: DB, userId: string, lessonId: string, languageCode: string) {
  const map = await getCourseMap(db, userId, languageCode);
  const lesson = map.levels.flatMap((l) => l.modules.flatMap((m) => m.units.flatMap((u) => u.lessons))).find((l) => l.id === lessonId);
  if (!lesson) throw new LearningError("not_found", "Lezione non trovata.");
  if (lesson.status === "locked") throw new LearningError("locked", "Completa prima le lezioni precedenti per sbloccare questa.");
  return lesson;
}

export interface SessionExercise {
  id: string;
  skill: Skill;
  view: PublicExercise;
}

export interface StartedSession {
  attemptId: string;
  mode: "lesson" | "weak_points";
  languageCode: string;
  speechLocale: string;
  script: LanguageConfig["script"];
  exercises: SessionExercise[];
  passThreshold: number;
}

export async function startLesson(db: DB, user: User, lessonId: string): Promise<StartedSession> {
  const ctx = await getLessonContext(db, lessonId);
  if (!ctx) throw new LearningError("not_found", "Lezione non trovata.");
  const enrollment = await getEnrollment(db, user.id, ctx.language.code);
  if (!enrollment) throw new LearningError("forbidden", "Non sei iscritto a questo corso.");
  await assertLessonAccessible(db, user.id, lessonId, ctx.language.code);

  const exs = await db.select().from(s.exercises).where(eq(s.exercises.lessonId, lessonId)).orderBy(asc(s.exercises.position));
  const [attempt] = await db
    .insert(s.lessonAttempts)
    .values({ userId: user.id, lessonId, languageCode: ctx.language.code, mode: "lesson", exerciseIds: exs.map((e) => e.id) })
    .returning();
  await db
    .insert(s.lessonProgress)
    .values({ userId: user.id, lessonId, status: "in_progress" })
    .onConflictDoNothing();

  return {
    attemptId: attempt!.id,
    mode: "lesson",
    languageCode: ctx.language.code,
    speechLocale: ctx.language.config.speech.locale,
    script: ctx.language.config.script,
    passThreshold: ctx.lesson.passThreshold,
    exercises: exs.map((e) => ({ id: e.id, skill: e.skill, view: toPublic(e.payload, `${attempt!.id}:${e.id}`, user.nativeLanguage) })),
  };
}

/** Remediation session built from the learner's weakest topics. */
export async function startWeakPointsSession(db: DB, user: User, languageCode: string): Promise<(StartedSession & { focus: { topic: string; mastery: number; lessonId: string | null }[] }) | null> {
  const lang = await getLanguage(db, languageCode);
  if (!lang) throw new LearningError("not_found", "Lingua non trovata.");
  const weak = await getWeakTopics(db, user.id, languageCode, 4);
  if (weak.length === 0) return null;
  const topics = weak.map((w) => w.topic);

  // Exercises from lessons the learner has already met, tagged with the weak topics.
  const seen = await db.select({ lessonId: s.lessonProgress.lessonId }).from(s.lessonProgress).where(eq(s.lessonProgress.userId, user.id));
  const seenIds = seen.map((x) => x.lessonId);
  if (!seenIds.length) return null;
  const candidates = await db
    .select()
    .from(s.exercises)
    .where(and(inArray(s.exercises.lessonId, seenIds), arrayOverlaps(s.exercises.topics, topics)));
  if (!candidates.length) return null;

  // Prefer exercises the learner got wrong or has not tried yet, max 10, spread across topics.
  const wrongIds = new Set(
    (
      await db
        .select({ id: s.exerciseAttempts.exerciseId })
        .from(s.exerciseAttempts)
        .where(and(eq(s.exerciseAttempts.userId, user.id), inArray(s.exerciseAttempts.exerciseId, candidates.map((c) => c.id)), sql`${s.exerciseAttempts.verdict} <> 'correct'`))
    ).map((r) => r.id),
  );
  const sorted = [...candidates].sort((a, b) => Number(wrongIds.has(b.id)) - Number(wrongIds.has(a.id)) || a.id.localeCompare(b.id));
  const picked: typeof candidates = [];
  for (let round = 0; picked.length < 10 && round < 10; round++) {
    for (const topic of topics) {
      const next = sorted.find((e) => e.topics.includes(topic) && !picked.includes(e));
      if (next && picked.length < 10) picked.push(next);
    }
  }

  const [attempt] = await db
    .insert(s.lessonAttempts)
    .values({ userId: user.id, lessonId: null, languageCode, mode: "weak_points", exerciseIds: picked.map((e) => e.id), focusTopics: topics })
    .returning();

  // Where to re-read the theory of each weak topic.
  const focus = weak.map((w) => ({ topic: w.topic, mastery: w.mastery, lessonId: candidates.find((c) => c.topics.includes(w.topic))?.lessonId ?? null }));
  return {
    attemptId: attempt!.id,
    mode: "weak_points",
    languageCode,
    speechLocale: lang.config.speech.locale,
    script: lang.config.script,
    passThreshold: 0.8,
    exercises: picked.map((e) => ({ id: e.id, skill: e.skill, view: toPublic(e.payload, `${attempt!.id}:${e.id}`, user.nativeLanguage) })),
    focus,
  };
}

export interface CheckResult extends EvaluationResult {
  firstTry: boolean;
  xp: number;
}

export async function checkAnswer(
  db: DB,
  user: User,
  input: { attemptId: string; exerciseId: string; answer: unknown; responseMs?: number },
): Promise<CheckResult> {
  const attempt = await db.query.lessonAttempts.findFirst({ where: and(eq(s.lessonAttempts.id, input.attemptId), eq(s.lessonAttempts.userId, user.id)) });
  if (!attempt) throw new LearningError("not_found", "Sessione non trovata.");
  if (attempt.completedAt) throw new LearningError("invalid", "Sessione già conclusa.");
  if (!attempt.exerciseIds.includes(input.exerciseId)) throw new LearningError("invalid", "Esercizio non appartenente a questa sessione.");
  const exercise = await db.query.exercises.findFirst({ where: eq(s.exercises.id, input.exerciseId) });
  const lang = await getLanguage(db, attempt.languageCode);
  if (!exercise || !lang) throw new LearningError("not_found", "Esercizio non trovato.");

  const evalCtx = {
    nativeLanguage: user.nativeLanguage,
    usesSpaces: lang.config.script.usesSpaces,
    diacritics: lang.config.orthography.diacritics,
    extraIgnoredChars: lang.config.orthography.extraIgnoredChars,
    skill: exercise.skill,
  };
  let result: EvaluationResult;
  let decoded: unknown;
  try {
    decoded = decodeAnswer(exercise.payload, `${attempt.id}:${exercise.id}`, input.answer);
    result = evaluate(exercise.payload, decoded, evalCtx);
  } catch {
    throw new LearningError("invalid", "Formato della risposta non valido.");
  }

  const previous = await db
    .select({ id: s.exerciseAttempts.id })
    .from(s.exerciseAttempts)
    .where(and(eq(s.exerciseAttempts.lessonAttemptId, attempt.id), eq(s.exerciseAttempts.exerciseId, exercise.id)))
    .limit(1);
  const firstTry = previous.length === 0;
  const xp = firstTry ? (result.verdict === "correct" ? XP.correct : result.verdict === "almost" ? XP.almost : 0) : 0;

  await db.transaction(async (tx) => {
    await tx.insert(s.exerciseAttempts).values({
      userId: user.id,
      lessonAttemptId: attempt.id,
      exerciseId: exercise.id,
      languageCode: attempt.languageCode,
      skill: exercise.skill,
      answer: input.answer as object,
      verdict: result.verdict,
      score: result.score,
      errorType: result.errorType,
      topics: exercise.topics,
      responseMs: input.responseMs ?? null,
      firstTry,
    });
    if (result.verdict === "skipped") return;
    if (firstTry) {
      await updateSkill(tx, user.id, attempt.languageCode, exercise.skill, result.score);
      await recordEvidence(tx, user.id, attempt.languageCode, { skill: exercise.skill, cefr: exercise.cefr, score: result.score, weight: EVIDENCE_WEIGHT.lessonExercise, source: "lesson", refId: exercise.id });
      await updateTopics(tx, user.id, attempt.languageCode, exercise.topics, result.score);
    }
    if (result.errorType) {
      await recordError(tx, user.id, attempt.languageCode, result.errorType, exercise.topics, { given: describeAnswer(exercise.payload, decoded, evalCtx), expected: result.expected });
    }
    await addActivity(tx, user.id, user.timezone, { xp, exercises: firstTry ? 1 : 0, correct: firstTry && result.verdict === "correct" ? 1 : 0 });
  });

  return { ...result, firstTry, xp };
}

export interface CompletionSummary {
  score: number;
  passed: boolean;
  passThreshold: number;
  answered: number;
  correct: number;
  xp: number;
  perSkill: Partial<Record<Skill, number>>;
  newCards: number;
  achievements: string[];
  nextLessonId: string | null;
  levelReached: Cefr | null;
}

export async function completeSession(db: DB, user: User, attemptId: string): Promise<CompletionSummary> {
  const attempt = await db.query.lessonAttempts.findFirst({ where: and(eq(s.lessonAttempts.id, attemptId), eq(s.lessonAttempts.userId, user.id)) });
  if (!attempt) throw new LearningError("not_found", "Sessione non trovata.");
  if (attempt.completedAt) throw new LearningError("invalid", "Sessione già conclusa.");

  const answers = await db
    .select()
    .from(s.exerciseAttempts)
    .where(and(eq(s.exerciseAttempts.lessonAttemptId, attemptId), eq(s.exerciseAttempts.firstTry, true)));
  const graded = answers.filter((a) => a.verdict !== "skipped");
  const answeredIds = new Set(answers.map((a) => a.exerciseId));
  const missing = attempt.exerciseIds.filter((id) => !answeredIds.has(id));
  // Unanswered exercises count as wrong: the score always reflects the whole session.
  const denominator = graded.length + missing.length;
  const score = denominator ? graded.reduce((a, b) => a + b.score, 0) / denominator : 0;

  const lesson = attempt.lessonId ? await db.query.lessons.findFirst({ where: eq(s.lessons.id, attempt.lessonId) }) : null;
  const passThreshold = lesson?.passThreshold ?? 0.8;
  const passed = score >= passThreshold;

  const perSkillAgg = new Map<Skill, { sum: number; n: number }>();
  for (const a of graded) {
    const x = perSkillAgg.get(a.skill) ?? { sum: 0, n: 0 };
    x.sum += a.score;
    x.n++;
    perSkillAgg.set(a.skill, x);
  }
  const perSkill = Object.fromEntries([...perSkillAgg].map(([k, v]) => [k, v.sum / v.n])) as Partial<Record<Skill, number>>;
  const correct = graded.filter((a) => a.verdict === "correct").length;

  let xp = 0;
  let newCards = 0;
  const unlockCodes: string[] = [];
  let levelReached: Cefr | null = null;

  await db.transaction(async (tx) => {
    await tx.update(s.lessonAttempts).set({ completedAt: new Date(), score, passed }).where(eq(s.lessonAttempts.id, attemptId));
    if (lesson) {
      const prev = await tx.query.lessonProgress.findFirst({ where: and(eq(s.lessonProgress.userId, user.id), eq(s.lessonProgress.lessonId, lesson.id)) });
      const wasCompleted = prev?.status === "completed";
      await tx
        .insert(s.lessonProgress)
        .values({ userId: user.id, lessonId: lesson.id, status: passed ? "completed" : "in_progress", bestScore: score, attempts: 1, completedAt: passed ? new Date() : null })
        .onConflictDoUpdate({
          target: [s.lessonProgress.userId, s.lessonProgress.lessonId],
          set: {
            status: wasCompleted || passed ? "completed" : "in_progress",
            bestScore: sql`greatest(${s.lessonProgress.bestScore}, ${score})`,
            attempts: sql`${s.lessonProgress.attempts} + 1`,
            completedAt: wasCompleted ? prev!.completedAt : passed ? new Date() : null,
            updatedAt: new Date(),
          },
        });

      if (passed) {
        xp += XP.lessonPassed + (score === 1 ? XP.perfect : 0);
        unlockCodes.push("first_lesson");
        if (score === 1) unlockCodes.push("perfect_lesson");
        // Lesson vocabulary enters spaced repetition.
        const words = await tx.select({ id: s.vocabItems.id }).from(s.vocabItems).where(eq(s.vocabItems.lessonId, lesson.id));
        if (words.length) {
          const now = new Date();
          const inserted = await tx
            .insert(s.srsCards)
            .values(words.map((w) => ({ userId: user.id, languageCode: attempt.languageCode, vocabItemId: w.id, ...newCard(now) })))
            .onConflictDoNothing()
            .returning({ id: s.srsCards.id });
          newCards = inserted.length;
        }
        if (lesson.kind === "unit_test") unlockCodes.push("unit_test_passed");
      }
      if (lesson.kind === "unit_test") {
        await tx.insert(s.assessmentResults).values({
          userId: user.id,
          languageCode: attempt.languageCode,
          kind: "unit_test",
          refId: lesson.id,
          score,
          perSkill,
          passed,
        });
      }
    } else if (attempt.mode === "weak_points" && passed) {
      unlockCodes.push("weak_point_fixed");
    }

    await addActivity(tx, user.id, user.timezone, { xp, lessonsCompleted: passed && lesson ? 1 : 0 });
    const sessionXp = graded.reduce((a, g) => a + (g.verdict === "correct" ? XP.correct : g.verdict === "almost" ? XP.almost : 0), 0);
    await tx.update(s.enrollments).set({ xp: sql`${s.enrollments.xp} + ${xp + sessionXp}` }).where(and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, attempt.languageCode)));
  });

  // Level evidence: every lesson of a level passed → the level is demonstrated.
  if (lesson && passed) levelReached = await updateDemonstratedLevel(db, user.id, attempt.languageCode);
  levelReached = (await syncCourseLevel(db, user.id, attempt.languageCode)) ?? levelReached;

  const streak = await getStreak(db, user.id, user.timezone);
  if (streak >= 3) unlockCodes.push("streak_3");
  if (streak >= 7) unlockCodes.push("streak_7");
  const achievementsUnlocked = await unlock(db, user.id, unlockCodes);

  let nextLessonId: string | null = null;
  if (lesson) {
    const map = await getCourseMap(db, user.id, attempt.languageCode);
    nextLessonId = map.next?.id ?? null;
  }
  return { score, passed, passThreshold, answered: graded.length, correct, xp, perSkill, newCards, achievements: achievementsUnlocked, nextLessonId, levelReached };
}

async function updateDemonstratedLevel(db: DB, userId: string, languageCode: string): Promise<Cefr | null> {
  const map = await getCourseMap(db, userId, languageCode);
  const enrollment = map.enrollment;
  if (!enrollment) return null;
  let reached: Cefr | null = null;
  for (const lv of map.levels) {
    if (!lv.published) break;
    const all = lv.modules.flatMap((m) => m.units.flatMap((u) => u.lessons));
    if (all.length && all.every((l) => l.status === "completed")) reached = lv.cefr;
    else break;
  }
  if (reached && cefrIndex(reached) > cefrIndex(enrollment.estimatedLevel ?? "A0")) {
    await db.update(s.enrollments).set({ estimatedLevel: reached }).where(eq(s.enrollments.id, enrollment.id));
    return reached;
  }
  return null;
}

export const nextCefr = (c: Cefr): Cefr | null => CEFR_ORDER[cefrIndex(c) + 1] ?? null;
