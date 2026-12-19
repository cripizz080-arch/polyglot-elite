/**
 * Speaking Studio against the real test database, with a fake speech recogniser, a fake grammar
 * checker and a fake AI provider (no network): consent is required, a read-aloud is aligned word
 * by word, answers are measured for fluency and clarity, role-plays get an in-character reply,
 * the final report merges the AI's judgement, the learner model is updated and the shared daily
 * AI budget is respected.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import { closeDb } from "@/server/db";
import type { ChatMessage, StructuredRequest, TutorProvider, TutorTurn } from "@/server/ai";
import { setGrammarCheckerForTests, type GrammarIssue } from "@/server/language/grammar";
import { setTranscriberForTests, type Transcript } from "@/server/speech/stt";
import { enroll } from "@/server/services/learning";
import { discardLastTurn, finishSpeakingSession, getSpeakingTask, listSpeakingTasks, speakingAnalysis, startSpeakingSession, submitSpeakingTurn } from "@/server/services/speaking";
import { db, newUser, resetLearnerData, s } from "./helpers";

const READ = "en.s.read-introduction";
const ANSWER = "en.s.questions-about-you";
const ROLEPLAY = "en.s.roleplay-cafe";

/** The "recording" is the text itself: the fake recogniser times it at two words a second. */
let nextLanguage = "en";
setTranscriberForTests(async (audio, _mime, language) => {
  const text = new TextDecoder().decode(audio).trim();
  const words = text.split(/\s+/).map((w, i) => ({ w, start: i * 0.5, end: i * 0.5 + 0.4, p: w.startsWith("~") ? 0.3 : 0.95 }));
  const t: Transcript = { text: text.replace(/~/g, ""), language, duration: words.length * 0.5 + 0.5, detectedLanguage: nextLanguage, detectedProbability: 0.99, words: words.map((w) => ({ ...w, w: w.w.replace(/~/g, "") })), engine: "fake" };
  return t;
});
setGrammarCheckerForTests(async (text) => {
  const out: GrammarIssue[] = [];
  for (const [fragment, category, fix] of [
    ["I has", "grammar", "I have"],
    ["helo", "spelling", "hello"],
  ] as const) {
    const offset = text.indexOf(fragment);
    if (offset >= 0) out.push({ offset, length: fragment.length, fragment, category, ruleId: `FAKE_${category}`, message: "fake", replacements: [fix], source: "languagetool" });
  }
  return out;
});

class FakeAi implements TutorProvider {
  readonly name = "fake";
  readonly model = "fake-1";
  calls: string[] = [];
  async generateTurn(_: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    throw new Error("not used");
  }
  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<z.infer<S>> {
    this.calls.push(req.schemaName);
    if (req.schemaName === "speaking_roleplay_turn") {
      const last = req.messages.at(-1)!.content;
      const ordered = /coffee/i.test(last);
      return {
        reply: ordered ? "Here you are. That's three pounds, please." : "What would you like?",
        corrections: /I wants/.test(last) ? [{ given: "I wants", corrected: "I want", category: "grammar", explanation: "Prima persona: I want." }] : [],
        goalReached: ordered,
      } as z.infer<S>;
    }
    const c = (score: number) => ({ score, comment: "ok" });
    return {
      criteria: { grammar: c(3), vocabulary: c(4), coherence: c(4), appropriateness: c(5) },
      errors: [{ turn: 0, given: "I has", corrected: "I have", category: "grammar", explanation: "Con I si usa have." }],
      strengths: ["Risposte complete"],
      priorities: ["Accordo soggetto-verbo"],
      levelShown: "A1",
    } as z.infer<S>;
  }
}

const say = (text: string) => ({ audio: new TextEncoder().encode(`${text} ${" ".repeat(Math.max(0, 1000 - text.length))}`), mime: "audio/webm" });

async function consentingLearner() {
  const user = await newUser();
  await enroll(db(), user, "en");
  const [u] = await db().update(s.users).set({ voiceConsentAt: new Date() }).where(eq(s.users.id, user.id)).returning();
  return u!;
}

beforeAll(resetLearnerData);
afterEach(() => {
  delete process.env.AI_DAILY_LIMIT;
  nextLanguage = "en";
});
afterAll(async () => {
  setTranscriberForTests(undefined);
  setGrammarCheckerForTests(undefined);
  await closeDb();
});

describe("speaking studio", () => {
  it("lists tasks for every level and needs consent before recording", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    const list = await listSpeakingTasks(db(), user, "en");
    expect(new Set(list.map((t) => t.cefr))).toEqual(new Set(["A1", "A2", "B1", "B2", "C1", "C2"]));
    expect(list.find((t) => t.id === ROLEPLAY)!.needsAi).toBe(true);
    const data = await getSpeakingTask(db(), user, ANSWER);
    expect(data.consent).toBe(false);
    expect(data.services.stt).toBe(true);
    expect(data.media?.lines.length).toBe(4);
    const session = await startSpeakingSession(db(), user, ANSWER);
    await expect(submitSpeakingTurn(db(), user, session.id, say("My name is Anna"))).rejects.toMatchObject({ code: "forbidden" });
  });

  it("aligns a read-aloud word by word and scores pronunciation on it", async () => {
    const user = await consentingLearner();
    const session = await startSpeakingSession(db(), user, READ);
    expect(session.next!.prompt).toContain("Manchester");
    // The learner skips "small" and the recogniser is unsure of "brother".
    const read = "Hello, my name is Tom and I'm from Manchester. I'm twenty-five years old and I work in a bookshop. I live in a flat with my ~brother. In the evening I like cooking, reading and watching films.";
    const out = await submitSpeakingTurn(db(), user, session.id, say(read));
    expect(out.session.next).toBeNull();
    const reading = (out.session.turns[0]!.measures as { reading: { words: { expected: string | null; status: string }[]; accuracy: number } }).reading;
    expect(reading.words.find((w) => w.expected === "small")!.status).toBe("omitted");
    expect(reading.accuracy).toBeGreaterThan(0.9);
    expect(reading.accuracy).toBeLessThan(1);

    const ai = new FakeAi();
    const done = await finishSpeakingSession(db(), user, session.id, { provider: ai });
    expect(ai.calls).toEqual([]); // a reading is not sent to the AI
    const report = done.session.report!;
    expect(report.criteria.pronunciation.score).not.toBeNull();
    expect(report.criteria.fluency.score).not.toBeNull();
    expect(report.criteria.grammar.score).toBeNull();
    expect(report.unclearWords).toEqual(["brother"]);
    expect(done.session.score).toBeGreaterThan(0.5);
    const errors = await db().select().from(s.errorPatterns).where(and(eq(s.errorPatterns.userId, user.id), eq(s.errorPatterns.errorType, "pronunciation")));
    expect(errors.length).toBe(1);
  });

  it("measures answers, keeps only speaker errors, and merges the AI's judgement", async () => {
    const user = await consentingLearner();
    const session = await startSpeakingSession(db(), user, ANSWER);
    // Spelling flags on a transcript are recognition artefacts, not the speaker's errors.
    let view = (await submitSpeakingTurn(db(), user, session.id, say("helo my name is Anna and I has a sister I am from Rome"))).session;
    expect(view.turns[0]!.issues.map((i) => i.category)).toEqual(["grammar"]);
    expect(view.next).toMatchObject({ index: 1, prompt: "Where do you live?" });

    // Redo the last answer.
    await submitSpeakingTurn(db(), user, session.id, say("I live in Rome"));
    view = await discardLastTurn(db(), user, session.id);
    expect(view.turns.length).toBe(1);

    // Another language is detected and reported.
    nextLanguage = "it";
    const wrong = await submitSpeakingTurn(db(), user, session.id, say("abito a Roma vicino al centro"));
    expect(wrong.wrongLanguage).toBe(true);
    nextLanguage = "en";
    await submitSpeakingTurn(db(), user, session.id, say("I work in an office in the centre of the city"));
    await submitSpeakingTurn(db(), user, session.id, say("At the weekend I like walking and reading books"));

    const ai = new FakeAi();
    const done = await finishSpeakingSession(db(), user, session.id, { provider: ai });
    expect(ai.calls).toEqual(["speaking_final_review"]);
    const r = done.session.report!;
    expect(r).toMatchObject({ ai: true, levelShown: "A1", priorities: ["Accordo soggetto-verbo"], wrongLanguageTurns: [1] });
    expect(r.criteria.grammar).toMatchObject({ score: 0.6, source: "ai" });
    expect(r.criteria.fluency.source).toBe("measured");
    expect(r.errors.map((e) => e.given)).toEqual(["I has"]);
    expect(r.measures.words).toBeGreaterThan(20);

    const skill = await db().query.skillScores.findFirst({ where: and(eq(s.skillScores.userId, user.id), eq(s.skillScores.skill, "speaking")) });
    expect(skill).toBeTruthy();
    const analysis = await speakingAnalysis(db(), user, "en");
    expect(analysis.sessions).toBe(1);
    expect(analysis.criteria.grammar).toBe(0.6);
    // A finished session accepts no more turns.
    await expect(submitSpeakingTurn(db(), user, session.id, say("hello again"))).rejects.toMatchObject({ code: "invalid" });
  });

  it("without the AI, leaves coherence and appropriateness unassessed and out of the score", async () => {
    const user = await consentingLearner();
    const session = await startSpeakingSession(db(), user, ANSWER);
    for (const a of ["My name is Anna I am from Rome", "I live in Rome", "I am a student", "I like reading"]) await submitSpeakingTurn(db(), user, session.id, say(a));
    const done = await finishSpeakingSession(db(), user, session.id, { provider: null });
    const r = done.session.report!;
    expect(r.ai).toBe(false);
    expect(r.criteria.coherence.score).toBeNull();
    expect(r.criteria.appropriateness.score).toBeNull();
    expect(r.criteria.grammar.source).toBe("measured");
    expect(done.session.score).toBeGreaterThan(0);
  });

  it("accepts the browser's transcript when there is no server recogniser, without fluency", async () => {
    const user = await consentingLearner();
    const session = await startSpeakingSession(db(), user, ANSWER);
    const out = await submitSpeakingTurn(db(), user, session.id, { transcript: "My name is Anna and I am from Rome", durationSec: 6 });
    expect(out.session.turns[0]!.engine).toBe("browser");
    const done = await finishSpeakingSession(db(), user, session.id, { provider: null });
    expect(done.session.report!.criteria.fluency.score).toBeNull();
    expect(done.session.report!.criteria.pronunciation.score).toBeNull();
  });

  it("runs a role-play with the AI until the goal is reached", async () => {
    const user = await consentingLearner();
    await expect(startSpeakingSession(db(), user, ROLEPLAY, { provider: null })).rejects.toMatchObject({ code: "invalid" });
    const ai = new FakeAi();
    const session = await startSpeakingSession(db(), user, ROLEPLAY, { provider: ai });
    let out = await submitSpeakingTurn(db(), user, session.id, say("Hello good morning"), { provider: ai });
    expect(out.session.turns[0]!.reply).toBe("What would you like?");
    expect(out.session.next).toMatchObject({ index: 1, prompt: "What would you like?" });
    out = await submitSpeakingTurn(db(), user, session.id, say("I wants a coffee please"), { provider: ai });
    expect(out.session.next).toBeNull();
    expect(out.session.turns[1]!.analysis!.corrections[0]).toMatchObject({ original: "I wants", corrected: "I want" });
    const done = await finishSpeakingSession(db(), user, session.id, { provider: ai });
    // The final review's errors plus the corrections made during the conversation.
    expect(done.session.report!.errors.map((e) => e.given)).toEqual(["I has", "I wants"]);
    const used = await db().select().from(s.aiUsage).where(and(eq(s.aiUsage.userId, user.id), eq(s.aiUsage.kind, "speaking")));
    expect(used.length).toBe(3);
  });

  it("respects the daily AI budget", async () => {
    process.env.AI_DAILY_LIMIT = "1";
    const user = await consentingLearner();
    const ai = new FakeAi();
    const session = await startSpeakingSession(db(), user, ROLEPLAY, { provider: ai });
    await submitSpeakingTurn(db(), user, session.id, say("Hello good morning"), { provider: ai });
    await expect(submitSpeakingTurn(db(), user, session.id, say("I would like a tea"), { provider: ai })).rejects.toMatchObject({ code: "invalid" });
    const done = await finishSpeakingSession(db(), user, session.id, { provider: ai });
    expect(done.session.report!.ai).toBe(false);
    expect(done.notes.join(" ")).toMatch(/Limite giornaliero/);
  });
});
