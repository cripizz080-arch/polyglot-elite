/**
 * The learner's level profile in a language: the dynamic CEFR estimate per skill
 * (src/server/engine/level-estimate.ts) computed from the evidence every graded activity leaves.
 *
 * The course level (enrollments.estimatedLevel, which unlocks the course map and drives the
 * recommendations) only moves up from here, and only when the profile is measured in at least
 * three of the four core skills with medium or high confidence: a single good session does not
 * move it, and a bad day does not lock lessons already open. The profile itself is shown as it
 * is, weaknesses included. None of this is an official certification.
 */
import { and, desc, eq, gte } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { cefrIndex } from "@/content/cefr";
import { estimateProfile, HALF_LIFE_DAYS, type Evidence, type LevelProfile } from "@/server/engine/level-estimate";

/** Evidence older than this weighs less than 1/16 and is ignored. */
const WINDOW_DAYS = HALF_LIFE_DAYS * 4;

export async function placementLevel(db: DB, userId: string, languageCode: string): Promise<s.Cefr | null> {
  const row = await db.query.placementSessions.findFirst({
    where: and(eq(s.placementSessions.userId, userId), eq(s.placementSessions.languageCode, languageCode), eq(s.placementSessions.status, "completed")),
    orderBy: desc(s.placementSessions.completedAt),
  });
  return row?.result?.level ?? null;
}

export async function levelProfile(db: DB, userId: string, languageCode: string, now = new Date()): Promise<LevelProfile & { placement: s.Cefr | null; evidenceCount: number }> {
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000);
  const rows = await db
    .select()
    .from(s.levelEvidence)
    .where(and(eq(s.levelEvidence.userId, userId), eq(s.levelEvidence.languageCode, languageCode), gte(s.levelEvidence.createdAt, since)));
  const evidence: Evidence[] = rows.map((r) => ({ skill: r.skill, cefr: r.cefr, score: r.score, weight: r.weight, source: r.source, at: r.createdAt }));
  const placement = await placementLevel(db, userId, languageCode);
  return { ...estimateProfile(evidence, placement, now), placement, evidenceCount: rows.length };
}

/**
 * Raises the course level to the profile's overall level when the profile is reliable.
 * Returns the new level, or null when nothing changed.
 */
export async function syncCourseLevel(db: DB, userId: string, languageCode: string): Promise<s.Cefr | null> {
  const enrollment = await db.query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, userId), eq(s.enrollments.languageCode, languageCode)) });
  if (!enrollment) return null;
  const p = await levelProfile(db, userId, languageCode);
  if (!p.overall || p.measuredCore < 3 || p.confidence === "low") return null;
  if (cefrIndex(p.overall) <= cefrIndex(enrollment.estimatedLevel ?? "A0")) return null;
  await db.update(s.enrollments).set({ estimatedLevel: p.overall }).where(eq(s.enrollments.id, enrollment.id));
  return p.overall;
}
