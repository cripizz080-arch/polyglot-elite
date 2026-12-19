/**
 * Time limits of the Examination Center, shared by the exam service and the labs whose endpoints
 * an exam reuses (a speaking session in exam mode refuses answers once its section's time is up).
 */
import { and, eq } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { LearningError } from "./learning";

/** Network and clock slack after a deadline, in seconds. */
export const EXAM_GRACE_SEC = 30;

export function sectionDeadline(attempt: Pick<s.ExamAttemptRow, "plan" | "sections">, section: s.ExamSection): number | null {
  const st = attempt.sections[section];
  if (!st.startedAt) return null;
  return new Date(st.startedAt).getTime() + attempt.plan[section].limitSec * 1000;
}

export function isOverTime(attempt: Pick<s.ExamAttemptRow, "plan" | "sections">, section: s.ExamSection, now = Date.now()): boolean {
  const d = sectionDeadline(attempt, section);
  return d !== null && now > d + EXAM_GRACE_SEC * 1000;
}

/** Throws when the exam section linked to a speaking session is over time or already submitted. */
export async function assertExamSpeakingOpen(db: DB, userId: string, attemptId: string) {
  const attempt = await db.query.examAttempts.findFirst({
    where: and(eq(s.examAttempts.id, attemptId), eq(s.examAttempts.userId, userId)),
  });
  if (!attempt || attempt.status !== "active" || attempt.sections.speaking.submittedAt) throw new LearningError("invalid", "Questa sezione d'esame è già chiusa.");
  if (isOverTime(attempt, "speaking")) throw new LearningError("invalid", "Il tempo della prova orale è scaduto: consegna la sezione.");
}
