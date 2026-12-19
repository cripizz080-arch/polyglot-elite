/**
 * Learner model: everything the adaptive system knows about a learner.
 * - skill mastery (EMA per skill)
 * - topic mastery (EMA per linguistic topic) → weak points
 * - recurring error patterns (type × topic) → tutor context & remediation
 * - daily activity (xp, streak, goals) and achievements
 */
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import { achievements, dailyActivity, errorPatterns, levelEvidence, skillScores, topicMastery, type Cefr, type ErrorType, type EvidenceSource, type Skill } from "@/server/db/schema";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;

/** Learning rate: fast at the beginning, then a stable 0.15. */
const alpha = (evidence: number) => Math.max(0.15, 1 / (evidence + 1));

export function localDay(timezone: string, date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export async function updateSkill(db: Tx, userId: string, languageCode: string, skill: Skill, outcome: number) {
  const row = await db.query.skillScores.findFirst({ where: and(eq(skillScores.userId, userId), eq(skillScores.languageCode, languageCode), eq(skillScores.skill, skill)) });
  const score = row ? row.score + alpha(row.evidence) * (outcome - row.score) : outcome;
  await db
    .insert(skillScores)
    .values({ userId, languageCode, skill, score, evidence: 1 })
    .onConflictDoUpdate({
      target: [skillScores.userId, skillScores.languageCode, skillScores.skill],
      set: { score, evidence: sql`${skillScores.evidence} + 1`, updatedAt: new Date() },
    });
}

/**
 * Evidence for the dynamic CEFR estimate (src/server/engine/level-estimate.ts): the score of a
 * graded activity, tagged with the level of the material and a weight (how much the activity
 * says about the learner: one question little, an exam section a lot).
 */
export const EVIDENCE_WEIGHT = {
  /** One lesson exercise (first try). */
  lessonExercise: 0.2,
  /** One comprehension question of a reading or listening (first try). */
  question: 0.25,
  /** A Writing Lab text or a Speaking Studio session, evaluated with AI / without AI (measurable criteria only). */
  production: 1,
  productionProvisional: 0.6,
  /** An exam section; provisional when writing or speaking was evaluated without AI. */
  examSection: 3,
  examSectionProvisional: 2,
} as const;

export async function recordEvidence(
  db: Tx,
  userId: string,
  languageCode: string,
  ev: { skill: Skill; cefr: Cefr; score: number; weight: number; source: EvidenceSource; refId?: string | null },
) {
  await db.insert(levelEvidence).values({ userId, languageCode, skill: ev.skill, cefr: ev.cefr, score: Math.max(0, Math.min(1, ev.score)), weight: ev.weight, source: ev.source, refId: ev.refId ?? null });
}

export async function updateTopics(db: Tx, userId: string, languageCode: string, topics: string[], outcome: number) {
  for (const topic of topics) {
    const row = await db.query.topicMastery.findFirst({ where: and(eq(topicMastery.userId, userId), eq(topicMastery.languageCode, languageCode), eq(topicMastery.topic, topic)) });
    const mastery = row ? row.mastery + alpha(row.total) * (outcome - row.mastery) : outcome;
    const correct = outcome >= 0.99 ? 1 : 0;
    await db
      .insert(topicMastery)
      .values({ userId, languageCode, topic, mastery, correct, total: 1 })
      .onConflictDoUpdate({
        target: [topicMastery.userId, topicMastery.languageCode, topicMastery.topic],
        set: { mastery, correct: sql`${topicMastery.correct} + ${correct}`, total: sql`${topicMastery.total} + 1`, lastSeenAt: new Date() },
      });
  }
}

export async function recordError(db: Tx, userId: string, languageCode: string, errorType: ErrorType, topics: string[], example: { given: string; expected: string }) {
  const topic = topics[0] ?? "general";
  await db
    .insert(errorPatterns)
    .values({ userId, languageCode, errorType, topic, occurrences: 1, lastExample: example })
    .onConflictDoUpdate({
      target: [errorPatterns.userId, errorPatterns.languageCode, errorPatterns.errorType, errorPatterns.topic],
      set: { occurrences: sql`${errorPatterns.occurrences} + 1`, lastExample: example, lastSeenAt: new Date() },
    });
}

export async function addActivity(
  db: Tx,
  userId: string,
  timezone: string,
  delta: Partial<{ xp: number; exercises: number; correct: number; reviews: number; lessonsCompleted: number; activeSeconds: number }>,
) {
  const day = localDay(timezone);
  const v = { xp: 0, exercises: 0, correct: 0, reviews: 0, lessonsCompleted: 0, activeSeconds: 0, ...delta };
  await db
    .insert(dailyActivity)
    .values({ userId, day, ...v })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.day],
      set: {
        xp: sql`${dailyActivity.xp} + ${v.xp}`,
        exercises: sql`${dailyActivity.exercises} + ${v.exercises}`,
        correct: sql`${dailyActivity.correct} + ${v.correct}`,
        reviews: sql`${dailyActivity.reviews} + ${v.reviews}`,
        lessonsCompleted: sql`${dailyActivity.lessonsCompleted} + ${v.lessonsCompleted}`,
        activeSeconds: sql`${dailyActivity.activeSeconds} + ${v.activeSeconds}`,
      },
    });
}

/** Consecutive days with activity, ending today (or yesterday if today is still empty). */
export async function getStreak(db: Tx, userId: string, timezone: string): Promise<number> {
  const rows = await db
    .select({ day: dailyActivity.day })
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, userId), sql`${dailyActivity.xp} > 0`))
    .orderBy(desc(dailyActivity.day))
    .limit(400);
  const days = new Set(rows.map((r) => r.day));
  const today = localDay(timezone);
  const cursor = new Date(`${today}T12:00:00Z`);
  if (!days.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export async function getActivity(db: Tx, userId: string, timezone: string, days: number) {
  const end = localDay(timezone);
  const start = new Date(`${end}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const startKey = start.toISOString().slice(0, 10);
  const rows = await db
    .select()
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, userId), gte(dailyActivity.day, startKey)))
    .orderBy(dailyActivity.day);
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const r = byDay.get(key);
    return { day: key, xp: r?.xp ?? 0, exercises: r?.exercises ?? 0, correct: r?.correct ?? 0, reviews: r?.reviews ?? 0, lessonsCompleted: r?.lessonsCompleted ?? 0 };
  });
}

export const ACHIEVEMENTS: Record<string, { title: string; description: string; icon: string }> = {
  placement_done: { title: "Punto di partenza", description: "Hai completato il test d'ingresso.", icon: "🧭" },
  first_lesson: { title: "Primo passo", description: "Hai superato la tua prima lezione.", icon: "🌱" },
  perfect_lesson: { title: "Senza errori", description: "Lezione superata al 100% al primo tentativo.", icon: "🎯" },
  unit_test_passed: { title: "Unità superata", description: "Hai superato una verifica di fine unità.", icon: "🏅" },
  streak_3: { title: "Costanza", description: "3 giorni di studio consecutivi.", icon: "🔥" },
  streak_7: { title: "Una settimana", description: "7 giorni di studio consecutivi.", icon: "📅" },
  reviews_50: { title: "Memoria lunga", description: "50 ripassi completati.", icon: "🧠" },
  weak_point_fixed: { title: "Punto debole superato", description: "Hai superato una sessione di recupero mirata.", icon: "🛠️" },
};

/** Unlocks achievements (idempotent); returns the codes newly unlocked. */
export async function unlock(db: Tx, userId: string, codes: string[]): Promise<string[]> {
  const fresh: string[] = [];
  for (const code of codes) {
    const res = await db.insert(achievements).values({ userId, code }).onConflictDoNothing().returning();
    if (res.length) fresh.push(code);
  }
  return fresh;
}

export async function getWeakTopics(db: Tx, userId: string, languageCode: string, limit = 5) {
  return db
    .select()
    .from(topicMastery)
    .where(and(eq(topicMastery.userId, userId), eq(topicMastery.languageCode, languageCode), lt(topicMastery.mastery, 0.6), gte(topicMastery.total, 2)))
    .orderBy(topicMastery.mastery)
    .limit(limit);
}

export async function getRecurringErrors(db: Tx, userId: string, languageCode: string, limit = 5) {
  return db
    .select()
    .from(errorPatterns)
    .where(and(eq(errorPatterns.userId, userId), eq(errorPatterns.languageCode, languageCode), gte(errorPatterns.occurrences, 2)))
    .orderBy(desc(errorPatterns.occurrences))
    .limit(limit);
}

/** Human-readable label for a topic tag such as "es.verbos.tener" (see content/topics.ts). */
export { topicLabel } from "@/content/topics";
