/**
 * Examination Center against the real test database, with a fake recogniser and a fake grammar
 * checker: an exam is composed from the lab pools, each section keeps its own clock on the
 * server, reading and listening are corrected only at submission, writing and speaking go through
 * their labs in exam mode, and the outcome follows the published threshold.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import { setTutorProviderForTests } from "@/server/ai";
import { setGrammarCheckerForTests } from "@/server/language/grammar";
import { setTranscriberForTests, type Transcript } from "@/server/speech/stt";
import type { PublicExercise } from "@/server/engine/public-view";
import { enroll } from "@/server/services/learning";
import { abandonExam, examOverview, examReview, getExam, openSection, recordExamPlay, saveExamAnswers, saveExamWriting, startExam, submitSection } from "@/server/services/exam";
import { discardLastTurn, finishSpeakingSession, submitSpeakingTurn } from "@/server/services/speaking";
import { exportUserData } from "@/server/services/account";
import { db, newUser, resetLearnerData, s, solve, wrong } from "./helpers";

setTranscriberForTests(async (audio, _mime, language) => {
  const text = new TextDecoder().decode(audio).trim();
  const words = text.split(/\s+/).map((w, i) => ({ w, start: i * 0.5, end: i * 0.5 + 0.4, p: 0.95 }));
  const t: Transcript = {
    text,
    language,
    duration: words.length * 0.5 + 0.5,
    detectedLanguage: language,
    detectedProbability: 0.99,
    words,
    engine: "fake",
  };
  return t;
});
/** The "recording" is the text itself, padded past the minimum size of a real recording. */
const say = (text: string) => ({
  audio: new TextEncoder().encode(text.padEnd(1200, " ")),
  mime: "audio/webm",
});

const NOTE = "Hi Sam! I am at the shop now. I buy milk and bread for breakfast. The kitchen is clean. See you tonight at home. Tom";

async function learner(consent = true) {
  const user = await newUser();
  await enroll(db(), user, "en");
  const [u] = await db()
    .update(s.users)
    .set({ voiceConsentAt: consent ? new Date() : null })
    .where(eq(s.users.id, user.id))
    .returning();
  return u!;
}

/** Moves a section's clock back, as if it had been opened `sec` seconds ago. */
async function rewind(attemptId: string, section: s.ExamSection, sec: number) {
  const a = (await db().query.examAttempts.findFirst({
    where: eq(s.examAttempts.id, attemptId),
  }))!;
  const sections = {
    ...a.sections,
    [section]: {
      ...a.sections[section],
      startedAt: new Date(Date.now() - sec * 1000).toISOString(),
    },
  };
  await db().update(s.examAttempts).set({ sections }).where(eq(s.examAttempts.id, attemptId));
}

async function payloads(attemptId: string) {
  const a = (await db().query.examAttempts.findFirst({
    where: eq(s.examAttempts.id, attemptId),
  }))!;
  const r = (await db().query.readings.findFirst({
    where: eq(s.readings.id, a.plan.reading.readingId),
  }))!;
  const l = (await db().query.listenings.findFirst({
    where: eq(s.listenings.id, a.plan.listening.listeningId),
  }))!;
  return {
    attempt: a,
    reading: new Map(r.questions.map((q) => [q.id, q.payload])),
    listening: new Map(l.tasks.map((t) => [t.id, t.payload])),
  };
}

beforeAll(resetLearnerData);
beforeAll(() => {
  setGrammarCheckerForTests(async () => []);
  setTutorProviderForTests(null);
});
afterEach(() => {
  setGrammarCheckerForTests(async () => []);
});
afterAll(async () => {
  setTranscriberForTests(undefined);
  setGrammarCheckerForTests(undefined);
  setTutorProviderForTests(undefined);
  await closeDb();
});

describe("Examination Center", () => {
  it("composes an exam from the lab pools, one active exam per language", async () => {
    const user = await learner();
    const overview = await examOverview(db(), user, "en");
    expect(overview.levels.find((l) => l.level === "A1")?.available).toBe(true);
    expect(overview.threshold).toBe(0.6);

    const { id } = await startExam(db(), user, "en", "A1");
    await expect(startExam(db(), user, "en", "A2")).rejects.toThrow(/esame in corso/);
    const exam = await getExam(db(), user, id);
    expect(exam.level).toBe("A1");
    for (const x of ["reading", "listening", "writing", "speaking"] as const) {
      expect(exam.sections[x].startedAt).toBeNull();
      expect(exam.sections[x].limitSec).toBeGreaterThan(0);
    }
    const a = (await db().query.examAttempts.findFirst({
      where: eq(s.examAttempts.id, id),
    }))!;
    // Without the AI, a role-play is never chosen for the speaking section.
    const sp = (await db().query.speakingTasks.findFirst({
      where: eq(s.speakingTasks.id, a.plan.speaking.taskId),
    }))!;
    expect(sp.kind).not.toBe("roleplay");
    expect(sp.cefr).toBe("A1");
    expect(a.plan.listening.maxPlays).toBe(2);

    // Someone else cannot see it.
    const other = await learner();
    await expect(getExam(db(), other, id)).rejects.toThrow(/non trovato/);
    await abandonExam(db(), user, id);
    expect((await examOverview(db(), user, "en")).active).toBeNull();
  });

  it("runs a whole exam: no feedback while answering, scores per section, outcome and review", async () => {
    const user = await learner();
    const { id } = await startExam(db(), user, "en", "A1");
    const { reading, listening } = await payloads(id);

    // Reading: questions without solutions; answers are autosaved and corrected only at the end.
    const r = await openSection(db(), user, id, "reading");
    if (r.section !== "reading") throw new Error("wrong section");
    expect(JSON.stringify(r.questions)).not.toMatch(/"answer"|"answers"/);
    const rAnswers = Object.fromEntries(r.questions.map((q) => [q.id, solve(reading.get(q.id)!, q.view)]));
    const first = r.questions[0]!.id;
    await saveExamAnswers(db(), user, id, "reading", {
      [first]: rAnswers[first],
      "not-a-question": 1,
    });
    const saved = (await db().query.examAttempts.findFirst({
      where: eq(s.examAttempts.id, id),
    }))!;
    expect(Object.keys(saved.sections.reading.answers!)).toEqual([first]);
    let exam = await submitSection(db(), user, id, "reading", {
      answers: rAnswers,
    });
    expect(exam.sections.reading.score).toBe(1);
    await expect(openSection(db(), user, id, "reading")).rejects.toThrow(/già consegnato/);

    // Listening: two plays at most; half the answers wrong.
    const l = await openSection(db(), user, id, "listening");
    if (l.section !== "listening") throw new Error("wrong section");
    expect(l.listening.file).toMatch(/\.(mp3|ogg|opus|wav)$/);
    expect((await recordExamPlay(db(), user, id)).plays).toBe(1);
    expect((await recordExamPlay(db(), user, id)).plays).toBe(2);
    await expect(recordExamPlay(db(), user, id)).rejects.toThrow(/al massimo 2/);
    const lAnswers = Object.fromEntries(l.questions.map((q, i) => [q.id, i % 2 === 0 ? solve(listening.get(q.id)!, q.view as PublicExercise) : wrong(listening.get(q.id)!)]));
    exam = await submitSection(db(), user, id, "listening", {
      answers: lAnswers,
    });
    const lScore = exam.sections.listening.score!;
    expect(lScore).toBeGreaterThan(0);
    expect(lScore).toBeLessThan(1);

    // Writing: autosaved, then corrected by the (fake) checker; no AI → provisional.
    const w = await openSection(db(), user, id, "writing");
    if (w.section !== "writing") throw new Error("wrong section");
    expect(w.task).not.toHaveProperty("modelAnswer");
    await saveExamWriting(db(), user, id, NOTE);
    exam = await submitSection(db(), user, id, "writing", {});
    expect(exam.sections.writing.score).not.toBeNull();
    expect(exam.sections.writing.provisional).toBe(true);

    // Speaking: every answer recorded through the Speaking Studio endpoints, no re-recording.
    const sp = await openSection(db(), user, id, "speaking");
    if (sp.section !== "speaking") throw new Error("wrong section");
    expect(sp.task).not.toHaveProperty("modelAnswer");
    let session = sp.session;
    while (session.next) session = (await submitSpeakingTurn(db(), user, session.id, say("My name is Tom and I live in a small flat in Leeds with my sister and our cat"))).session;
    await expect(discardLastTurn(db(), user, session.id)).rejects.toThrow(/non si cancellano/);
    await expect(finishSpeakingSession(db(), user, session.id)).rejects.toThrow(/consegnando la sezione/);
    exam = await submitSection(db(), user, id, "speaking");
    expect(exam.status).toBe("done");
    expect(exam.sections.speaking.provisional).toBe(true);

    const result = exam.result!;
    const scores = (["reading", "listening", "writing", "speaking"] as const).map((x) => exam.sections[x].score!);
    expect(result.overall).toBeCloseTo(scores.reduce((a, b) => a + b, 0) / 4, 1);
    expect(result.passed).toBe(result.overall! >= 0.6 && scores.every((x) => x >= 0.6));
    if (lScore < 0.6) expect(result.weaknesses.some((w) => w.section === "listening")).toBe(true);

    const overview = await examOverview(db(), user, "en");
    expect(overview.history[0]).toMatchObject({ id, level: "A1" });
    const review = await examReview(db(), user, id);
    expect(review.reading.items).toHaveLength(r.questions.length);
    expect(review.writing?.text).toBe(NOTE);
    expect(review.speaking?.turns.length).toBeGreaterThan(0);

    // Exam answers update the learner model, not the lab progress.
    const skills = await db().select().from(s.skillScores).where(eq(s.skillScores.userId, user.id));
    expect(skills.some((x) => x.skill === "reading")).toBe(true);
    expect(await db().select().from(s.readingProgress).where(eq(s.readingProgress.userId, user.id))).toHaveLength(0);

    // GDPR export includes the exams.
    const data = await exportUserData(db(), user.id);
    expect(data!.exams).toHaveLength(1);

    // Each section is one piece of strong evidence for the level estimate; the writing and
    // speaking done inside the exam are not counted a second time as lab work.
    const ev = data!.levelEvidence;
    expect(ev.map((e) => e.skill).sort()).toEqual(["listening", "reading", "speaking", "writing"]);
    expect(ev.every((e) => e.source === "exam" && e.cefr === "A1" && e.weight >= 2)).toBe(true);
  });

  it("enforces the time limit on the server", async () => {
    const user = await learner();
    const { id } = await startExam(db(), user, "en", "A1");
    const { reading } = await payloads(id);
    const r = await openSection(db(), user, id, "reading");
    if (r.section !== "reading") throw new Error("wrong section");
    const q = r.questions[0]!;
    await saveExamAnswers(db(), user, id, "reading", {
      [q.id]: solve(reading.get(q.id)!, q.view),
    });

    await rewind(id, "reading", 60 * 60);
    const all = Object.fromEntries(r.questions.map((x) => [x.id, solve(reading.get(x.id)!, x.view)]));
    await expect(saveExamAnswers(db(), user, id, "reading", all)).rejects.toThrow(/tempo è scaduto/);
    // A late submission counts only the answer saved in time.
    const exam = await submitSection(db(), user, id, "reading", {
      answers: all,
    });
    expect(exam.sections.reading.overtime).toBe(true);
    expect(exam.sections.reading.score).toBeCloseTo(1 / r.questions.length, 1);

    // Speaking: answers are refused once the section's time is up.
    const sp = await openSection(db(), user, id, "speaking");
    if (sp.section !== "speaking") throw new Error("wrong section");
    await rewind(id, "speaking", 60 * 60);
    await expect(submitSpeakingTurn(db(), user, sp.session.id, say("Hello my name is Ann"))).rejects.toThrow(/tempo della prova orale/);
    const done = await submitSection(db(), user, id, "speaking");
    expect(done.sections.speaking.score).toBe(0);
  });

  it("leaves the outcome undetermined when the writing cannot be assessed", async () => {
    const user = await learner();
    setGrammarCheckerForTests(undefined);
    const prev = process.env.LANGUAGETOOL_URL;
    delete process.env.LANGUAGETOOL_URL;
    try {
      const { id } = await startExam(db(), user, "en", "A1");
      await openSection(db(), user, id, "writing");
      let exam = await submitSection(db(), user, id, "writing", { text: NOTE });
      expect(exam.sections.writing.score).toBeNull();
      expect(exam.sections.writing.note).toMatch(/non può essere valutata/);
      for (const x of ["reading", "listening", "speaking"] as const) {
        await openSection(db(), user, id, x);
        exam = await submitSection(db(), user, id, x, {});
      }
      expect(exam.status).toBe("done");
      expect(exam.result!.overall).toBeNull();
      expect(exam.passed).toBeNull();
      // Empty sections are worth zero, never skipped.
      expect(exam.sections.reading.score).toBe(0);
      expect(exam.sections.speaking.score).toBe(0);
    } finally {
      if (prev) process.env.LANGUAGETOOL_URL = prev;
    }
  });
});
