/** Aggregates for the dashboard, progress page and dictionary. */
import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { SKILLS } from "@/content/types";
import { getCourseMap } from "./learning";
import { getActivity, getRecurringErrors, getStreak, getWeakTopics, localDay, ACHIEVEMENTS, topicLabel } from "./learner-model";
import { dueCount, srsStats } from "./srs";
import { nextRecommendedReading } from "./reading";

type User = typeof s.users.$inferSelect;

export async function getDashboard(db: DB, user: User, languageCode: string) {
  const enrollment = await db.query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, languageCode)) });
  const [map, streak, activity, skills, weak, errors, due, srs, assessments, unlocked, nextReading] = await Promise.all([
    getCourseMap(db, user.id, languageCode),
    getStreak(db, user.id, user.timezone),
    getActivity(db, user.id, user.timezone, 30),
    db.select().from(s.skillScores).where(and(eq(s.skillScores.userId, user.id), eq(s.skillScores.languageCode, languageCode))),
    getWeakTopics(db, user.id, languageCode, 5),
    getRecurringErrors(db, user.id, languageCode, 5),
    dueCount(db, user.id, languageCode),
    srsStats(db, user.id, languageCode),
    db.select().from(s.assessmentResults).where(and(eq(s.assessmentResults.userId, user.id), eq(s.assessmentResults.languageCode, languageCode))).orderBy(desc(s.assessmentResults.createdAt)).limit(10),
    db.select().from(s.achievements).where(eq(s.achievements.userId, user.id)).orderBy(desc(s.achievements.unlockedAt)),
    nextRecommendedReading(db, user.id, languageCode, enrollment?.estimatedLevel ?? null),
  ]);
  const today = activity.find((a) => a.day === localDay(user.timezone));
  const skillMap = Object.fromEntries(SKILLS.map((k) => [k, skills.find((x) => x.skill === k) ?? null]));
  return {
    map,
    streak,
    activity,
    todayXp: today?.xp ?? 0,
    dailyGoal: user.dailyGoalXp,
    skills: skillMap as Record<(typeof SKILLS)[number], (typeof skills)[number] | null>,
    weak: weak.map((w) => ({ ...w, label: topicLabel(w.topic) })),
    errors: errors.map((e) => ({ ...e, label: topicLabel(e.topic) })),
    due,
    nextReading,
    srs,
    assessments,
    achievements: unlocked.map((a) => ({ ...a, ...(ACHIEVEMENTS[a.code] ?? { title: a.code, description: "", icon: "★" }) })),
  };
}

export async function lessonHistory(db: DB, userId: string, languageCode: string, limit = 20) {
  return db
    .select({ attempt: s.lessonAttempts, lesson: s.lessons })
    .from(s.lessonAttempts)
    .leftJoin(s.lessons, eq(s.lessons.id, s.lessonAttempts.lessonId))
    .where(and(eq(s.lessonAttempts.userId, userId), eq(s.lessonAttempts.languageCode, languageCode), sql`${s.lessonAttempts.completedAt} is not null`))
    .orderBy(desc(s.lessonAttempts.completedAt))
    .limit(limit);
}

/** Integrated dictionary over the verified course vocabulary (both directions). */
export async function searchDictionary(db: DB, languageCode: string, q: string, userId?: string) {
  const query = q.trim();
  if (!query) return [];
  const like = `%${query.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
  return db
    .select({ vocab: s.vocabItems, lesson: s.lessons })
    .from(s.vocabItems)
    .leftJoin(s.lessons, eq(s.lessons.id, s.vocabItems.lessonId))
    .where(
      and(
        eq(s.vocabItems.languageCode, languageCode),
        // Course words, plus the learner's own saved words (never other learners').
        userId ? or(isNull(s.vocabItems.ownerId), eq(s.vocabItems.ownerId, userId)) : isNull(s.vocabItems.ownerId),
        or(ilike(s.vocabItems.term, like), ilike(s.vocabItems.reading, like), sql`${s.vocabItems.translation}->>'it' ilike ${like}`),
      ),
    )
    .orderBy(sql`length(${s.vocabItems.term})`)
    .limit(30);
}

export async function toggleBookmark(db: DB, userId: string, kind: "lesson" | "vocab", refId: string) {
  const existing = await db.query.bookmarks.findFirst({ where: and(eq(s.bookmarks.userId, userId), eq(s.bookmarks.kind, kind), eq(s.bookmarks.refId, refId)) });
  if (existing) {
    await db.delete(s.bookmarks).where(and(eq(s.bookmarks.userId, userId), eq(s.bookmarks.kind, kind), eq(s.bookmarks.refId, refId)));
    return false;
  }
  await db.insert(s.bookmarks).values({ userId, kind, refId });
  return true;
}

export async function listBookmarks(db: DB, userId: string) {
  const rows = await db.select().from(s.bookmarks).where(eq(s.bookmarks.userId, userId)).orderBy(desc(s.bookmarks.createdAt));
  const lessonIds = rows.filter((r) => r.kind === "lesson").map((r) => r.refId);
  const lessons = lessonIds.length ? await db.select().from(s.lessons).where(sql`${s.lessons.id} = any(${sql.param(lessonIds)}::text[])`) : [];
  return { rows, lessons };
}
