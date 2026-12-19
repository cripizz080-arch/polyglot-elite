/**
 * Adaptive engine against the real test database: every graded activity leaves level-tagged
 * evidence, the level profile is computed from it, the course level only rises on a reliable
 * profile, and the review deck counts the words met in texts and used in the learner's own.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import { setGrammarCheckerForTests } from "@/server/language/grammar";
import { enroll } from "@/server/services/learning";
import { checkReadingAnswer, getReading, saveWordForReview } from "@/server/services/reading";
import { submitWriting } from "@/server/services/writing";
import { levelProfile, syncCourseLevel } from "@/server/services/level";
import { saveCorrectionWord } from "@/server/services/personal-words";
import { listCards } from "@/server/services/srs";
import { exportUserData } from "@/server/services/account";
import { db, newUser, resetLearnerData, s, solve } from "./helpers";

setGrammarCheckerForTests(async (text) => {
  const offset = text.indexOf("beatiful");
  return offset >= 0 ? [{ offset, length: 8, fragment: "beatiful", category: "spelling", ruleId: "FAKE", message: "fake", replacements: ["beautiful"], source: "languagetool" }] : [];
});

beforeAll(resetLearnerData);
afterAll(async () => {
  setGrammarCheckerForTests(undefined);
  await closeDb();
});

const cardOf = async (userId: string, vocabItemId: string) => (await db().query.srsCards.findFirst({ where: and(eq(s.srsCards.userId, userId), eq(s.srsCards.vocabItemId, vocabItemId)) }))!;

describe("adaptive engine", () => {
  it("a reading leaves evidence at its level and counts the deck words met in it, once", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    const data = await getReading(db(), user, "de.r.mail-vermieterin");
    const heizung = data.glossary.find((g) => g.term === "die Heizung")!;
    await saveWordForReview(db(), user, heizung.vocabId);

    const row = (await db().query.readings.findFirst({ where: eq(s.readings.id, "de.r.mail-vermieterin") }))!;
    for (const [i, q] of row.questions.entries()) await checkReadingAnswer(db(), user, { readingId: row.id, questionId: q.id, answer: solve(q.payload, data.questions[i]!.view) });

    const ev = await db().select().from(s.levelEvidence).where(eq(s.levelEvidence.userId, user.id));
    expect(ev).toHaveLength(row.questions.length);
    expect(ev.every((e) => e.cefr === row.cefr && e.source === "reading" && e.score === 1 && e.weight === 0.25)).toBe(true);
    expect((await cardOf(user.id, heizung.vocabId)).exposures).toBe(1);

    // Answering again after completion is not a new reading of the text.
    await checkReadingAnswer(db(), user, { readingId: row.id, questionId: row.questions[0]!.id, answer: solve(row.questions[0]!.payload, data.questions[0]!.view) });
    expect((await cardOf(user.id, heizung.vocabId)).exposures).toBe(1);

    // One session at one level is not a demonstrated level: the profile says what is missing.
    const p = await levelProfile(db(), user.id, "de");
    const reading = p.skills.find((x) => x.skill === "reading")!;
    expect(reading.level).toBeNull();
    expect(reading.next?.missing.join(" ")).toMatch(/giorni diversi/);
  });

  it("a written text counts the deck words used in it and its corrections can enter review", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    for (const id of ["en.v.thank-you", "en.v.tired", "en.v.city"]) await saveWordForReview(db(), user, id);
    const text =
      "Hi Tom, thank you for your message. Last weekend I went to Florence with my sister. We saw many beatiful paintings and we were very tired in the evening. How was your weekend? Write soon! Anna";
    const out = await submitWriting(db(), user, "en.w.email-weekend", text, { provider: null });

    expect((await cardOf(user.id, "en.v.thank-you")).uses).toBe(1);
    expect((await cardOf(user.id, "en.v.tired")).uses).toBe(1);
    expect((await cardOf(user.id, "en.v.city")).uses).toBe(0);

    // Evidence without AI: measurable criteria only, so it weighs less.
    const [ev] = await db().select().from(s.levelEvidence).where(eq(s.levelEvidence.userId, user.id));
    expect(ev).toMatchObject({ skill: "writing", source: "writing", weight: 0.6, refId: out.submission.id });

    const saved = await saveCorrectionWord(db(), user, { source: "writing", refId: out.submission.id, term: "beautiful", meaning: "bello" });
    expect(saved.created).toBe(true);
    const cards = await listCards(db(), user, "en");
    const b = cards.find((c) => c.term === "beautiful")!;
    expect(b).toMatchObject({ translation: "bello", mastery: "new", uses: 0, right: 0, wrong: 0 });
    expect(b.source).toMatch(/Writing Lab/);

    // Only from the learner's own texts.
    const other = await newUser();
    await enroll(db(), other, "en");
    await expect(saveCorrectionWord(db(), other, { source: "writing", refId: out.submission.id, term: "beautiful", meaning: "bello" })).rejects.toMatchObject({ code: "not_found" });
  });

  it("the course level rises only on a reliable profile, and never falls", async () => {
    const user = await newUser();
    await enroll(db(), user, "es");
    const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000);
    const add = (skill: s.Skill, cefr: s.Cefr, score: number, daysAgo: number) =>
      db().insert(s.levelEvidence).values({ userId: user.id, languageCode: "es", skill, cefr, score, weight: 1, source: "reading", createdAt: at(daysAgo) });

    // Two skills demonstrated at B1: not enough for an overall level.
    for (const skill of ["reading", "listening"] as const) for (const d of [0, 1, 2, 3]) await add(skill, "B1", 0.85, d);
    expect(await syncCourseLevel(db(), user.id, "es")).toBeNull();

    for (const d of [0, 1, 2, 3]) await add("writing", "B1", 0.8, d);
    const p = await levelProfile(db(), user.id, "es");
    expect(p.measuredCore).toBe(3);
    expect(p.overall).toBe("B1");
    expect(await syncCourseLevel(db(), user.id, "es")).toBe("B1");
    const enr = await db().query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, "es")) });
    expect(enr!.estimatedLevel).toBe("B1");

    // A bad week at A2 makes the profile unstable but does not lock what is open.
    for (const skill of ["reading", "listening", "writing"] as const) for (const d of [0, 1, 2]) await add(skill, "A2", 0.2, d);
    const after = await levelProfile(db(), user.id, "es");
    expect(after.skills.find((x) => x.skill === "reading")!.unstable).toBe(true);
    expect(await syncCourseLevel(db(), user.id, "es")).toBeNull();
    const still = await db().query.enrollments.findFirst({ where: and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, "es")) });
    expect(still!.estimatedLevel).toBe("B1");

    const exported = await exportUserData(db(), user.id);
    expect(exported!.levelEvidence.length).toBe(21);
  });
});
