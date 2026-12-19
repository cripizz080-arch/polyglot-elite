/**
 * End-to-end service flow against a real PostgreSQL database (polyglot_test):
 * register → login → enroll → placement → first lesson → corrections → completion → SRS → dashboard.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import { AuthError, createPasswordReset, createSession, getUserBySessionToken, resetPassword, verifyCredentials, registerUser } from "@/server/services/auth";
import { enroll, getCourseMap, startLesson, checkAnswer, completeSession, startWeakPointsSession, LearningError } from "@/server/services/learning";
import { startPlacement, answerPlacement, skipPlacement } from "@/server/services/placement";
import { getDueCards, submitReview, dueCount } from "@/server/services/srs";
import { getDashboard, searchDictionary } from "@/server/services/dashboard";
import { db, newUser, payloadOf, resetLearnerData, s, solve, wrong } from "./helpers";

beforeAll(resetLearnerData);
afterAll(closeDb);

describe("authentication", () => {
  it("registers, rejects duplicates and weak passwords, logs in with sessions", async () => {
    const user = await registerUser(db(), { email: "Ana@Example.com", password: "password123", displayName: "Ana" });
    expect(user.email).toBe("ana@example.com");
    await expect(registerUser(db(), { email: "ana@example.com", password: "password123", displayName: "Ana" })).rejects.toBeInstanceOf(AuthError);
    await expect(registerUser(db(), { email: "b@example.com", password: "short", displayName: "B" })).rejects.toThrow();

    const ok = await verifyCredentials(db(), "ANA@example.com", "password123");
    expect(ok.id).toBe(user.id);
    const { token } = await createSession(db(), user.id);
    expect((await getUserBySessionToken(db(), token))?.id).toBe(user.id);
    expect(await getUserBySessionToken(db(), "not-a-token")).toBeNull();
    // the raw token is never stored
    const stored = await db().select().from(s.sessions).where(eq(s.sessions.userId, user.id));
    expect(stored.length).toBe(1);
    expect(stored[0]!.id).not.toBe(token);
    expect(stored[0]!.id).toHaveLength(64);
  });

  it("locks the account after repeated failures", async () => {
    await registerUser(db(), { email: "lock@example.com", password: "password123", displayName: "L" });
    for (let i = 0; i < 5; i++) await expect(verifyCredentials(db(), "lock@example.com", "wrong-password1")).rejects.toBeInstanceOf(AuthError);
    // even the right password is refused while locked
    await expect(verifyCredentials(db(), "lock@example.com", "password123")).rejects.toMatchObject({ code: "locked" });
  });

  it("resets the password with a single-use token and revokes sessions", async () => {
    const user = await registerUser(db(), { email: "reset@example.com", password: "password123", displayName: "R" });
    const { token: session } = await createSession(db(), user.id);
    expect(await createPasswordReset(db(), "nobody@example.com")).toBeNull();
    const reset = await createPasswordReset(db(), "reset@example.com");
    expect(reset).not.toBeNull();
    await resetPassword(db(), reset!.token, "newpassword456");
    await expect(resetPassword(db(), reset!.token, "another789xyz")).rejects.toBeInstanceOf(AuthError);
    expect(await getUserBySessionToken(db(), session)).toBeNull();
    expect((await verifyCredentials(db(), "reset@example.com", "newpassword456")).id).toBe(user.id);
  });
});

describe("enrollment", () => {
  it("offers exactly the four courses and refuses unknown languages", async () => {
    const user = await newUser();
    const codes = (await db().select().from(s.languages)).map((l) => l.code).sort();
    expect(codes).toEqual(["de", "en", "es", "ru"]);
    await expect(enroll(db(), user, "fr")).rejects.toMatchObject({ code: "not_found" });
    for (const code of codes) await expect(enroll(db(), user, code)).resolves.toBeTruthy();
    // enrolling switches the active language; each language keeps an independent profile
    const enrollments = await db().select().from(s.enrollments).where(eq(s.enrollments.userId, user.id));
    expect(enrollments).toHaveLength(4);
  });
});

describe("placement test", () => {
  it("runs adaptively and stores an estimated level", async () => {
    const user = await newUser();
    let state = await startPlacement(db(), user, "es");
    expect(state.item).not.toBeNull();
    // the public item never contains the answer key
    expect(JSON.stringify(state.item!.view)).not.toMatch(/"answers?"/);
    let guard = 0;
    while (state.status === "active" && state.item && guard++ < 30) {
      const item = await db().query.placementItems.findFirst({ where: eq(s.placementItems.id, state.item.id) });
      // a strong A2-ish learner: right on A1/A2, wrong above
      const good = item!.cefr === "A1" || item!.cefr === "A2";
      state = await answerPlacement(db(), user, {
        sessionId: state.sessionId,
        itemId: state.item.id,
        answer: good ? solve(item!.payload, state.item.view) : wrong(item!.payload),
      });
    }
    expect(state.status).toBe("completed");
    expect(state.answered).toBeGreaterThanOrEqual(10);
    expect(["A1", "A2", "B1"]).toContain(state.result!.level);
    const enrollment = await db().query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, "es")) });
    expect(enrollment?.placementStatus).toBe("completed");
    expect(enrollment?.estimatedLevel).toBe(state.result!.level);
    const assessments = await db().select().from(s.assessmentResults).where(eq(s.assessmentResults.userId, user.id));
    expect(assessments.some((a) => a.kind === "placement")).toBe(true);
  });

  it("rejects out-of-order answers", async () => {
    const user = await newUser();
    const state = await startPlacement(db(), user, "en");
    await expect(answerPlacement(db(), user, { sessionId: state.sessionId, itemId: "en.p.nope", answer: { index: 0 } })).rejects.toBeInstanceOf(LearningError);
  });

  it("places a learner in Russian (Cyrillic answers) independently of other languages", async () => {
    const user = await newUser();
    let state = await startPlacement(db(), user, "ru");
    let guard = 0;
    while (state.status === "active" && state.item && guard++ < 30) {
      const item = await db().query.placementItems.findFirst({ where: eq(s.placementItems.id, state.item.id) });
      state = await answerPlacement(db(), user, { sessionId: state.sessionId, itemId: state.item.id, answer: solve(item!.payload, state.item.view) });
    }
    expect(state.result!.level).toBe("C2");
    const es = await db().query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, "es")) });
    expect(es).toBeUndefined();
  });
});

describe("lessons, corrections and progress", () => {
  it("teaches the first lesson, corrects mistakes and saves progress", async () => {
    const user = await newUser();
    await skipPlacement(db(), user, "es");
    const map = await getCourseMap(db(), user.id, "es");
    const first = map.next!;
    expect(first).toBeTruthy();
    // later lessons are locked for an A0 learner
    const allLessons = map.levels.flatMap((l) => l.modules.flatMap((m) => m.units.flatMap((u) => u.lessons)));
    expect(allLessons.filter((l) => l.status === "locked").length).toBeGreaterThan(0);
    const locked = allLessons.find((l) => l.status === "locked")!;
    await expect(startLesson(db(), user, locked.id)).rejects.toMatchObject({ code: "locked" });

    const session = await startLesson(db(), user, first.id);
    expect(session.exercises.length).toBeGreaterThanOrEqual(6);

    // First exercise: a wrong answer gets a correction with an explanation.
    const [ex0, ...rest] = session.exercises;
    const p0 = await payloadOf(ex0!.id);
    const bad = await checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: ex0!.id, answer: wrong(p0) });
    expect(bad.verdict).toBe("incorrect");
    expect(bad.explanation.length).toBeGreaterThan(0);
    expect(bad.expected.length).toBeGreaterThan(0);
    expect(bad.firstTry).toBe(true);
    // The retry is accepted but does not count for the score.
    const retry = await checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: ex0!.id, answer: solve(p0, ex0!.view) });
    expect(retry.verdict).toBe("correct");
    expect(retry.firstTry).toBe(false);
    expect(retry.xp).toBe(0);

    for (const ex of rest) {
      const r = await checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: ex.id, answer: solve(await payloadOf(ex.id), ex.view) });
      expect(r.verdict, `${ex.id} should be solvable`).toBe("correct");
    }
    // Exercises from another lesson are rejected.
    await expect(checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: "es.nope", answer: { index: 0 } })).rejects.toBeInstanceOf(LearningError);

    const summary = await completeSession(db(), user, session.attemptId);
    const n = session.exercises.length;
    expect(summary.score).toBeCloseTo((n - 1) / n, 5);
    expect(summary.passed).toBe(summary.score >= summary.passThreshold);
    expect(summary.passed).toBe(true);
    expect(summary.achievements).toContain("first_lesson");
    expect(summary.newCards).toBeGreaterThan(0);
    expect(summary.nextLessonId).not.toBe(first.id);
    await expect(completeSession(db(), user, session.attemptId)).rejects.toBeInstanceOf(LearningError);

    const progress = await db().query.lessonProgress.findFirst({ where: and(eq(s.lessonProgress.userId, user.id), eq(s.lessonProgress.lessonId, first.id)) });
    expect(progress?.status).toBe("completed");
    const after = await getCourseMap(db(), user.id, "es");
    expect(after.next?.id).toBe(summary.nextLessonId);

    // Learner model updated.
    const skills = await db().select().from(s.skillScores).where(eq(s.skillScores.userId, user.id));
    expect(skills.length).toBeGreaterThan(0);
    const errors = await db().select().from(s.errorPatterns).where(eq(s.errorPatterns.userId, user.id));
    expect(errors.length).toBeGreaterThan(0);

    // Vocabulary entered spaced repetition and is due now.
    expect(await dueCount(db(), user.id, "es")).toBe(summary.newCards);
    const cards = await getDueCards(db(), user, "es");
    expect(cards[0]!.mode).toBe("recognition");
    const review = await submitReview(db(), user, { cardId: cards[0]!.cardId, mode: "recognition", rating: 3 });
    expect(review.nextDue.getTime()).toBeGreaterThan(Date.now());
    expect(await dueCount(db(), user.id, "es")).toBe(summary.newCards - 1);
    await expect(submitReview(db(), user, { cardId: cards[1]!.cardId, mode: "production" })).rejects.toBeInstanceOf(LearningError);

    const dash = await getDashboard(db(), user, "es");
    expect(dash.todayXp).toBeGreaterThan(0);
    expect(dash.streak).toBe(1);
    expect(dash.map.completed).toBe(1);
  });

  it("fails a lesson when the score is under the threshold and keeps the next one locked", async () => {
    const user = await newUser();
    await skipPlacement(db(), user, "en");
    const map = await getCourseMap(db(), user.id, "en");
    const session = await startLesson(db(), user, map.next!.id);
    for (const ex of session.exercises) {
      await checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: ex.id, answer: wrong(await payloadOf(ex.id)) });
    }
    const summary = await completeSession(db(), user, session.attemptId);
    expect(summary.passed).toBe(false);
    expect(summary.newCards).toBe(0);
    const after = await getCourseMap(db(), user.id, "en");
    expect(after.next?.id).toBe(map.next!.id);

    // Weak points practice targets what went wrong.
    const weak = await startWeakPointsSession(db(), user, "en");
    expect(weak).not.toBeNull();
    expect(weak!.exercises.length).toBeGreaterThan(0);
    expect(weak!.focus.length).toBeGreaterThan(0);
  });

  it("counts unanswered exercises as wrong", async () => {
    const user = await newUser();
    await skipPlacement(db(), user, "es");
    const map = await getCourseMap(db(), user.id, "es");
    const session = await startLesson(db(), user, map.next!.id);
    const ex = session.exercises[0]!;
    await checkAnswer(db(), user, { attemptId: session.attemptId, exerciseId: ex.id, answer: solve(await payloadOf(ex.id), ex.view) });
    const summary = await completeSession(db(), user, session.attemptId);
    expect(summary.score).toBeCloseTo(1 / session.exercises.length, 5);
    expect(summary.passed).toBe(false);
  });

  it("isolates users from each other's sessions", async () => {
    const a = await newUser("A");
    const b = await newUser("B");
    await skipPlacement(db(), a, "es");
    const map = await getCourseMap(db(), a.id, "es");
    const session = await startLesson(db(), a, map.next!.id);
    const ex = session.exercises[0]!;
    await expect(checkAnswer(db(), b, { attemptId: session.attemptId, exerciseId: ex.id, answer: { index: 0 } })).rejects.toMatchObject({ code: "not_found" });
    await expect(completeSession(db(), b, session.attemptId)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("dictionary", () => {
  it("searches the verified vocabulary in both directions", async () => {
    const es = await searchDictionary(db(), "es", "hola");
    expect(es.some((r) => r.vocab.term.toLowerCase() === "hola")).toBe(true);
    const it_ = await searchDictionary(db(), "es", "grazie");
    expect(it_.some((r) => r.vocab.term.toLowerCase() === "gracias")).toBe(true);
    expect(await searchDictionary(db(), "es", "%")).toEqual([]);
  });
});
