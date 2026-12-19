/**
 * Reading Studio against the real test database: listing calibrated on level, no solutions
 * in the reader payload, first-answer semantics, completion and saving glossed words.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import { enroll } from "@/server/services/learning";
import { checkReadingAnswer, getReading, listReadings, readingFit, savePersonalWord, saveWordForReview } from "@/server/services/reading";
import { searchDictionary } from "@/server/services/dashboard";
import { exportUserData } from "@/server/services/account";
import { db, newUser, resetLearnerData, s, solve, wrong } from "./helpers";

beforeAll(resetLearnerData);
afterAll(closeDb);

describe("readingFit", () => {
  it("recommends texts at the learner's level or one above", () => {
    expect(readingFit("A2", "A2")).toBe("recommended");
    expect(readingFit("B1", "A2")).toBe("recommended");
    expect(readingFit("B2", "A2")).toBe("challenging");
    expect(readingFit("A1", "B1")).toBe("easy");
    expect(readingFit("A1", null)).toBe("recommended");
  });
});

describe("reading studio", () => {
  it("requires enrollment", async () => {
    const user = await newUser();
    await expect(getReading(db(), user, "de.r.jonas-tag")).rejects.toMatchObject({ code: "forbidden" });
  });

  it("lists, reads, grades only the first answer and records completion", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    await db().update(s.enrollments).set({ estimatedLevel: "A2" }).where(and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, "de")));

    const list = await listReadings(db(), user, "de");
    expect(list.level).toBe("A2");
    expect(list.readings.length).toBeGreaterThanOrEqual(4);
    const byId = new Map(list.readings.map((r) => [r.id, r]));
    expect(byId.get("de.r.jonas-tag")!.fit).toBe("easy");
    expect(byId.get("de.r.mail-vermieterin")!.fit).toBe("recommended");
    expect(byId.get("de.r.verwandlung")!.fit).toBe("challenging");
    expect(byId.get("de.r.verwandlung")!.source).toMatchObject({ kind: "public_domain", author: "Franz Kafka" });

    const data = await getReading(db(), user, "de.r.mail-vermieterin");
    expect(data.reading.paragraphs.length).toBeGreaterThan(0);
    expect(data.reading.paragraphs[0]!.translation).not.toBe("");
    expect(data.glossary.find((g) => g.term === "die Heizung")?.translation).toBe("il riscaldamento; il termosifone");
    // The reader payload never carries solutions.
    const json = JSON.stringify(data.questions);
    expect(json).not.toMatch(/"answer"/);
    expect(json).not.toMatch(/explanation/);

    const row = await db().query.readings.findFirst({ where: eq(s.readings.id, "de.r.mail-vermieterin") });
    const [q1, ...rest] = row!.questions;

    // First answer wrong: it counts; the retry does not change the learner model.
    const first = await checkReadingAnswer(db(), user, { readingId: row!.id, questionId: q1!.id, answer: wrong(q1!.payload) });
    expect(first.verdict).toBe("incorrect");
    expect(first.firstTry).toBe(true);
    expect(first.explanation).toBeTruthy();
    const retry = await checkReadingAnswer(db(), user, { readingId: row!.id, questionId: q1!.id, answer: solve(q1!.payload, data.questions[0]!.view) });
    expect(retry.verdict).toBe("correct");
    expect(retry.firstTry).toBe(false);
    expect(retry.xp).toBe(0);
    expect(retry.completion).toBeNull();

    let last;
    for (const q of rest) {
      const view = data.questions.find((x) => x.id === q.id)!.view;
      last = await checkReadingAnswer(db(), user, { readingId: row!.id, questionId: q.id, answer: solve(q.payload, view) });
      expect(last.xp).toBe(5);
    }
    const n = row!.questions.length;
    expect(last!.completion).toEqual({ firstScore: (n - 1) / n, lastScore: 1, bestScore: 1 });

    const errors = await db().select().from(s.errorPatterns).where(eq(s.errorPatterns.userId, user.id));
    expect(errors.length).toBe(1);

    const after = await listReadings(db(), user, "de");
    const done = after.readings.find((r) => r.id === row!.id)!;
    expect(done.done).toBe(true);
    expect(done.firstScore).toBeCloseTo((n - 1) / n);
    expect(done.bestScore).toBe(1);
    expect((await getReading(db(), user, row!.id)).questions.every((q) => q.answered)).toBe(true);
  });

  it("rejects questions from another text", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    await expect(checkReadingAnswer(db(), user, { readingId: "de.r.jonas-tag", questionId: "de.r.verwandlung.q1", answer: { index: 0 } })).rejects.toMatchObject({ code: "invalid" });
  });

  it("saves a glossed word to spaced repetition once", async () => {
    const user = await newUser();
    await enroll(db(), user, "ru");
    const data = await getReading(db(), user, "ru.r.dacha");
    const word = data.glossary.find((g) => g.term === "дача")!;
    expect(word.saved).toBe(false);
    expect(await saveWordForReview(db(), user, word.vocabId)).toEqual({ added: true });
    expect(await saveWordForReview(db(), user, word.vocabId)).toEqual({ added: false });
    const again = await getReading(db(), user, "ru.r.dacha");
    expect(again.glossary.find((g) => g.term === "дача")!.saved).toBe(true);
    const list = await listReadings(db(), user, "ru");
    expect(list.readings.find((r) => r.id === "ru.r.dacha")!.glossedSaved).toBe(1);
    // Not enrolled in German: refused.
    const de = await db().query.vocabItems.findFirst({ where: eq(s.vocabItems.languageCode, "de") });
    await expect(saveWordForReview(db(), user, de!.id)).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("word analysis and personal words", () => {
  it("ships the analysis, the profile and dictionary data with the text", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    const data = await getReading(db(), user, "de.r.mail-vermieterin");
    expect(data.reading.profile).toMatchObject({ minutes: expect.any(Number), lexicalDifficulty: expect.stringMatching(/bassa|media|alta/) });
    expect(data.reading.objectives.grammar.length).toBeGreaterThan(0);
    expect(data.analysis!.paragraphs.length).toBe(data.reading.paragraphs.length);
    const text = data.reading.paragraphs[0]!.text;
    const heizung = data.analysis!.paragraphs[0]!.find((t) => text.slice(t.s, t.e) === "Heizung")!;
    expect(heizung).toMatchObject({ l: "Heizung", p: "NOUN" });
    expect(data.lexicon.Heizung!.pos[0]!.g.length).toBeGreaterThan(0);
    // The glossary entry "die Heizung" is found from the lemma.
    expect(data.vocab.heizung!.some((v) => v.term === "die Heizung" && !v.personal)).toBe(true);
  });

  it("saves a word with the learner's meaning in context, privately", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    const data = await getReading(db(), user, "de.r.mail-vermieterin");
    const text = data.reading.paragraphs[0]!.text;
    const start = text.indexOf("erreicht");
    expect(start).toBeGreaterThan(0);

    const first = await savePersonalWord(db(), user, { readingId: "de.r.mail-vermieterin", paragraph: 0, start, meaning: "raggiungere" });
    expect(first.created).toBe(true);
    const item = await db().query.vocabItems.findFirst({ where: eq(s.vocabItems.id, first.vocabId) });
    expect(item).toMatchObject({ term: "erreichen", origin: "personal", ownerId: user.id, partOfSpeech: "verb", translation: { it: "raggiungere" } });
    expect(item!.context).toMatchObject({ readingId: "de.r.mail-vermieterin", form: "erreicht", lemma: "erreichen" });
    expect(item!.context!.sentence).toBe("Ich habe schon zweimal versucht, Sie anzurufen, aber ich habe Sie leider nicht erreicht.");
    const cards = await db().select().from(s.srsCards).where(and(eq(s.srsCards.userId, user.id), eq(s.srsCards.vocabItemId, first.vocabId)));
    expect(cards.length).toBe(1);

    // Saving the same lemma again updates the meaning, keeps one item and one card.
    const second = await savePersonalWord(db(), user, { readingId: "de.r.mail-vermieterin", paragraph: 0, start, meaning: "riuscire a contattare" });
    expect(second).toEqual({ vocabId: first.vocabId, created: false });
    const again = await getReading(db(), user, "de.r.mail-vermieterin");
    expect(again.vocab.erreichen![0]).toMatchObject({ personal: true, translation: "riuscire a contattare", saved: true });
    expect((await db().select().from(s.srsCards).where(eq(s.srsCards.userId, user.id))).length).toBe(1);

    // The learner finds it in the dictionary and in the data export.
    expect((await searchDictionary(db(), "de", "erreichen", user.id)).some((r) => r.vocab.id === first.vocabId)).toBe(true);
    expect((await exportUserData(db(), user.id))!.personalWords.map((w) => w.id)).toEqual([first.vocabId]);

    // Nobody else sees it or can add it to their own review.
    const other = await newUser();
    await enroll(db(), other, "de");
    expect((await searchDictionary(db(), "de", "erreichen", other.id)).some((r) => r.vocab.id === first.vocabId)).toBe(false);
    expect(((await getReading(db(), other, "de.r.mail-vermieterin")).vocab.erreichen ?? []).some((v) => v.id === first.vocabId || v.personal)).toBe(false);
    await expect(saveWordForReview(db(), other, first.vocabId)).rejects.toMatchObject({ code: "not_found" });
  });

  it("refuses positions that are not words of the text", async () => {
    const user = await newUser();
    await enroll(db(), user, "de");
    await expect(savePersonalWord(db(), user, { readingId: "de.r.mail-vermieterin", paragraph: 0, start: 1, meaning: "x" })).rejects.toMatchObject({ code: "invalid" });
    await expect(savePersonalWord(db(), user, { readingId: "de.r.mail-vermieterin", paragraph: 99, start: 0, meaning: "x" })).rejects.toMatchObject({ code: "invalid" });
    await expect(savePersonalWord(db(), user, { readingId: "de.r.nope", paragraph: 0, start: 0, meaning: "x" })).rejects.toMatchObject({ code: "not_found" });
    const ru = await newUser();
    await expect(savePersonalWord(db(), ru, { readingId: "de.r.mail-vermieterin", paragraph: 0, start: 0, meaning: "x" })).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("next recommended reading", () => {
  it("skips texts already read and texts far above the level", async () => {
    const { nextRecommendedReading } = await import("@/server/services/reading");
    const user = await newUser();
    await enroll(db(), user, "es");
    expect((await nextRecommendedReading(db(), user.id, "es", "A2"))?.id).toBe("es.r.fin-de-semana-sevilla");
    expect((await nextRecommendedReading(db(), user.id, "es", null))?.id).toBe("es.r.mi-barrio");
    await db().insert(s.readingProgress).values({ userId: user.id, readingId: "es.r.fin-de-semana-sevilla", languageCode: "es", attempts: 1, firstScore: 1, bestScore: 1 });
    // The library is ordered by level: the other A2 text comes before the B1 ones.
    expect((await nextRecommendedReading(db(), user.id, "es", "A2"))?.id).toBe("es.r.frida-kahlo");
    await db().insert(s.readingProgress).values({ userId: user.id, readingId: "es.r.frida-kahlo", languageCode: "es", attempts: 1, firstScore: 1, bestScore: 1 });
    expect((await nextRecommendedReading(db(), user.id, "es", "A2"))?.id).toBe("es.r.teletrabajo");
    expect((await nextRecommendedReading(db(), user.id, "es", "C2"))?.id).toBe("es.r.niebla");
    await db().insert(s.readingProgress).values({ userId: user.id, readingId: "es.r.niebla", languageCode: "es", attempts: 1, firstScore: 1, bestScore: 1 });
    expect(await nextRecommendedReading(db(), user.id, "es", "C2")).toBeNull();
  });
});
