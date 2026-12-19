/**
 * GDPR: data portability (export) and right to erasure (account deletion).
 * Deletion cascades through every learner table (all foreign keys to users are ON DELETE CASCADE).
 */
import { eq } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { AuthError, verifyPassword } from "./auth";

export async function exportUserData(db: DB, userId: string) {
  const user = await db.query.users.findFirst({ where: eq(s.users.id, userId) });
  if (!user) return null;
  const { passwordHash, ...profile } = user;
  void passwordHash; // never exported
  const [enrollments, placement, lessonProgress, lessonAttempts, exerciseAttempts, skills, topics, errors, cards, reviews, assessments, activity, achievements, bookmarks, conversations, readingProgress, listeningProgress, personalWords] =
    await Promise.all([
      db.select().from(s.enrollments).where(eq(s.enrollments.userId, userId)),
      db.select().from(s.placementSessions).where(eq(s.placementSessions.userId, userId)),
      db.select().from(s.lessonProgress).where(eq(s.lessonProgress.userId, userId)),
      db.select().from(s.lessonAttempts).where(eq(s.lessonAttempts.userId, userId)),
      db.select().from(s.exerciseAttempts).where(eq(s.exerciseAttempts.userId, userId)),
      db.select().from(s.skillScores).where(eq(s.skillScores.userId, userId)),
      db.select().from(s.topicMastery).where(eq(s.topicMastery.userId, userId)),
      db.select().from(s.errorPatterns).where(eq(s.errorPatterns.userId, userId)),
      db.select().from(s.srsCards).where(eq(s.srsCards.userId, userId)),
      db.select().from(s.srsReviews).where(eq(s.srsReviews.userId, userId)),
      db.select().from(s.assessmentResults).where(eq(s.assessmentResults.userId, userId)),
      db.select().from(s.dailyActivity).where(eq(s.dailyActivity.userId, userId)),
      db.select().from(s.achievements).where(eq(s.achievements.userId, userId)),
      db.select().from(s.bookmarks).where(eq(s.bookmarks.userId, userId)),
      db.select().from(s.tutorConversations).where(eq(s.tutorConversations.userId, userId)),
      db.select().from(s.readingProgress).where(eq(s.readingProgress.userId, userId)),
      db.select().from(s.listeningProgress).where(eq(s.listeningProgress.userId, userId)),
      db.select().from(s.vocabItems).where(eq(s.vocabItems.ownerId, userId)),
    ]);
  const [writingSubmissions, speakingSessions, aiUsage, exams, levelEvidence] = await Promise.all([
    db.select().from(s.writingSubmissions).where(eq(s.writingSubmissions.userId, userId)),
    db.select().from(s.speakingSessions).where(eq(s.speakingSessions.userId, userId)),
    db.select().from(s.aiUsage).where(eq(s.aiUsage.userId, userId)),
    db.select().from(s.examAttempts).where(eq(s.examAttempts.userId, userId)),
    db.select().from(s.levelEvidence).where(eq(s.levelEvidence.userId, userId)),
  ]);
  // Speaking turns hold transcripts only: recordings are never stored.
  const speakingTurns = speakingSessions.length
    ? (await Promise.all(speakingSessions.map((x) => db.select().from(s.speakingTurns).where(eq(s.speakingTurns.sessionId, x.id))))).flat()
    : [];
  const messages = conversations.length
    ? (await Promise.all(conversations.map((c) => db.select().from(s.tutorMessages).where(eq(s.tutorMessages.conversationId, c.id))))).flat()
    : [];
  return {
    format: "polyglot-elite-export/1",
    exportedAt: new Date().toISOString(),
    profile,
    enrollments,
    placement,
    lessonProgress,
    lessonAttempts,
    exerciseAttempts,
    skills,
    topics,
    errors,
    srs: { cards, reviews },
    personalWords,
    assessments,
    activity,
    achievements,
    bookmarks,
    readingProgress,
    listeningProgress,
    writing: writingSubmissions,
    speaking: { sessions: speakingSessions, turns: speakingTurns },
    exams,
    levelEvidence,
    aiUsage,
    tutor: { conversations, messages },
  };
}

export async function deleteAccount(db: DB, userId: string, password: string) {
  const user = await db.query.users.findFirst({ where: eq(s.users.id, userId) });
  if (!user) return;
  if (!(await verifyPassword(password, user.passwordHash))) throw new AuthError("invalid_credentials", "Password non corretta.");
  await db.delete(s.users).where(eq(s.users.id, userId));
}
