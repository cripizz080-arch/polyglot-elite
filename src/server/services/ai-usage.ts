/**
 * AI cost control shared by every feature that calls the AI provider (tutor, Writing Lab,
 * Speaking Studio, exams): each call is recorded, and a learner cannot exceed AI_DAILY_LIMIT
 * calls in 24 hours (default 80; TUTOR_DAILY_LIMIT is still read for older configurations).
 */
import { and, count, eq, gte } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { AiError } from "@/server/ai";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;

export function aiDailyLimit(): number {
  for (const v of [process.env.AI_DAILY_LIMIT, process.env.TUTOR_DAILY_LIMIT]) {
    const n = Number(v);
    if (v && Number.isFinite(n) && n > 0) return Math.floor(n);
  }
  return 80;
}

export async function aiCallsToday(db: Tx, userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const [row] = await db
    .select({ n: count() })
    .from(s.aiUsage)
    .where(and(eq(s.aiUsage.userId, userId), gte(s.aiUsage.createdAt, since)));
  return row?.n ?? 0;
}

export async function hasAiBudget(db: Tx, userId: string): Promise<boolean> {
  return (await aiCallsToday(db, userId)) < aiDailyLimit();
}

export async function assertAiBudget(db: Tx, userId: string): Promise<void> {
  if (!(await hasAiBudget(db, userId)))
    throw new AiError("rate_limited", `Hai raggiunto il limite di ${aiDailyLimit()} richieste all'AI nelle ultime 24 ore. Riprova più tardi.`);
}

export async function recordAiUsage(db: Tx, userId: string, kind: (typeof s.aiUsage.$inferInsert)["kind"]): Promise<void> {
  await db.insert(s.aiUsage).values({ userId, kind });
}
