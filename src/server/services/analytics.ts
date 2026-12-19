/** Progress analytics for one language: accuracy, speed, retention and level history. */
import { and, desc, eq, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";

export async function getAnalytics(db: DB, userId: string, languageCode: string) {
  const [weekly, bySkill, byError, retention, levels] = await Promise.all([
    // First-try accuracy and median response time per ISO week (last 12 weeks).
    db.execute<{ week: string; answers: number; accuracy: number; median_ms: number | null }>(sql`
      select to_char(date_trunc('week', created_at), 'YYYY-MM-DD') as week,
             count(*)::int as answers,
             avg(score)::float as accuracy,
             percentile_cont(0.5) within group (order by response_ms)::float as median_ms
      from ${s.exerciseAttempts}
      where user_id = ${userId} and language_code = ${languageCode} and first_try and verdict <> 'skipped'
        and created_at > now() - interval '12 weeks'
      group by 1 order by 1`),
    db.execute<{ skill: s.Skill; answers: number; accuracy: number; median_ms: number | null }>(sql`
      select skill, count(*)::int as answers, avg(score)::float as accuracy,
             percentile_cont(0.5) within group (order by response_ms)::float as median_ms
      from ${s.exerciseAttempts}
      where user_id = ${userId} and language_code = ${languageCode} and first_try and verdict <> 'skipped'
      group by skill`),
    db
      .select({ errorType: s.errorPatterns.errorType, n: sql<number>`sum(${s.errorPatterns.occurrences})::int` })
      .from(s.errorPatterns)
      .where(and(eq(s.errorPatterns.userId, userId), eq(s.errorPatterns.languageCode, languageCode)))
      .groupBy(s.errorPatterns.errorType)
      .orderBy(desc(sql`sum(${s.errorPatterns.occurrences})`)),
    // Retention: share of reviews of already-learned cards (elapsed ≥ 1 day) that were recalled.
    db.execute<{ reviews: number; recalled: number }>(sql`
      select count(*)::int as reviews, count(*) filter (where r.rating > 1)::int as recalled
      from ${s.srsReviews} r join ${s.srsCards} c on c.id = r.card_id
      where r.user_id = ${userId} and c.language_code = ${languageCode} and r.elapsed_days >= 1`),
    db
      .select({ kind: s.assessmentResults.kind, level: s.assessmentResults.level, score: s.assessmentResults.score, passed: s.assessmentResults.passed, refId: s.assessmentResults.refId, createdAt: s.assessmentResults.createdAt })
      .from(s.assessmentResults)
      .where(and(eq(s.assessmentResults.userId, userId), eq(s.assessmentResults.languageCode, languageCode)))
      .orderBy(s.assessmentResults.createdAt),
  ]);
  const r = retention.rows[0];
  return {
    weekly: weekly.rows,
    bySkill: bySkill.rows,
    byError,
    retention: r && r.reviews > 0 ? { reviews: r.reviews, rate: r.recalled / r.reviews } : null,
    assessments: levels,
  };
}
