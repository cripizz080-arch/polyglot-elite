/**
 * Writing Lab against the real test database, with a fake grammar checker and a fake AI
 * provider (no network): the check shows where the problems are but not the fixes, corrections
 * made by the learner are counted, revealed ones are not, the AI review runs only at the first
 * check and at submission, and the shared daily AI budget is respected.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import { closeDb } from "@/server/db";
import type { ChatMessage, StructuredRequest, TutorProvider, TutorTurn } from "@/server/ai";
import { setGrammarCheckerForTests, type GrammarIssue } from "@/server/language/grammar";
import { enroll } from "@/server/services/learning";
import { saveWritingDraft, checkWriting, getWritingTask, listWritingTasks, revealWritingIssue, submitWriting, writingAnalysis } from "@/server/services/writing";
import { db, newUser, resetLearnerData, s } from "./helpers";

const TASK = "en.w.email-weekend";

/** Flags "have went" (grammar) and "beatiful" (spelling) wherever they appear. */
setGrammarCheckerForTests(async (text) => {
  const out: GrammarIssue[] = [];
  for (const [fragment, category, fix] of [
    ["have went", "grammar", "went"],
    ["beatiful", "spelling", "beautiful"],
  ] as const) {
    const offset = text.indexOf(fragment);
    if (offset >= 0) out.push({ offset, length: fragment.length, fragment, category, ruleId: `FAKE_${category}`, message: "fake", replacements: [fix], source: "languagetool" });
  }
  return out;
});

class FakeReviewer implements TutorProvider {
  readonly name = "fake";
  readonly model = "fake-1";
  calls: string[] = [];
  async generateTurn(_: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    throw new Error("not used");
  }
  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<z.infer<S>> {
    this.calls.push(req.schemaName);
    const text = req.messages[0]!.content;
    const issues = text.includes("I go to Florence") ? [{ fragment: "I go to Florence", category: "grammar", hint: "Quando è successo?", explanation: "Azione conclusa nel passato: past simple.", correction: "I went to Florence" }] : [];
    if (req.schemaName === "writing_check") return { issues } as z.infer<S>;
    const c = (score: number) => ({ score, comment: "ok" });
    return {
      issues,
      criteria: { task: c(4), coherence: c(4), vocabulary: c(3), grammar: c(3), register: c(5) },
      pointsCovered: [{ point: "where you went and who with", covered: true }],
      strengths: ["Struttura chiara"],
      priorities: ["Past simple dei verbi irregolari"],
      levelShown: "A2",
    } as z.infer<S>;
  }
}

const DRAFT =
  "Hi Tom, last weekend I go to Florence with my sister. We have went to the Uffizi and we saw many beatiful paintings. In the evening we ate pizza near the river. The best thing was the view from the cathedral. How was your weekend? Write soon! Anna";

beforeAll(resetLearnerData);
afterEach(() => {
  delete process.env.AI_DAILY_LIMIT;
});
afterAll(async () => {
  setGrammarCheckerForTests(undefined);
  await closeDb();
});

const aiCalls = async (userId: string) => (await db().select().from(s.aiUsage).where(and(eq(s.aiUsage.userId, userId), eq(s.aiUsage.kind, "writing")))).length;

describe("writing lab", () => {
  it("requires enrollment", async () => {
    const user = await newUser();
    await expect(getWritingTask(db(), user, TASK)).rejects.toMatchObject({ code: "forbidden" });
    await expect(checkWriting(db(), user, TASK, DRAFT, null)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("lists tasks for every level and keeps the model answer back until submission", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    const list = await listWritingTasks(db(), user, "en");
    expect(new Set(list.map((t) => t.cefr))).toEqual(new Set(["A1", "A2", "B1", "B2", "C1", "C2"]));
    const data = await getWritingTask(db(), user, TASK);
    expect(data.task.modelAnswer).toBeNull();
    expect(data.services.grammar).toBe(true);
  });

  it("shows where the problems are, counts self-corrections and excludes revealed ones", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    const ai = new FakeReviewer();

    const first = await checkWriting(db(), user, TASK, DRAFT, ai);
    expect(ai.calls).toEqual(["writing_check"]);
    expect(first.aiUsed).toBe(true);
    const issues = first.submission.issues;
    expect(issues.map((i) => [i.fragment, i.category, i.source])).toEqual([
      ["I go to Florence", "grammar", "ai"],
      ["have went", "grammar", "languagetool"],
      ["beatiful", "spelling", "languagetool"],
    ]);
    // The fixes stay on the server until the learner asks or submits.
    for (const i of issues) expect(i).toMatchObject({ correction: null, explanation: null, canReveal: true });
    expect(JSON.stringify(first)).not.toContain("beautiful");

    // The learner asks for one correction: it no longer counts as their own.
    const spelling = issues.find((i) => i.category === "spelling")!;
    const shown = await revealWritingIssue(db(), user, TASK, spelling.id);
    expect(shown.correction).toBe("beautiful");

    // They fix the verb themselves and the spelling with the help; the AI is not called again.
    const second = await checkWriting(db(), user, TASK, DRAFT.replace("have went", "went").replace("beatiful", "beautiful"), ai);
    expect(ai.calls).toEqual(["writing_check"]);
    expect(second.fixedSinceFirst).toBe(2);
    // The AI's issue stays open while its fragment is still in the text.
    expect(second.submission.issues.map((i) => i.fragment)).toEqual(["I go to Florence"]);

    const fixedText = DRAFT.replace("have went", "went").replace("beatiful", "beautiful").replace("I go to Florence", "I went to Florence");
    const result = await submitWriting(db(), user, TASK, fixedText, { provider: null });
    const review = result.submission.review!;
    expect(review.ai).toBe(false);
    expect(review.selfCorrected).toBe(2); // "have went" and the AI's verb, not the revealed spelling
    expect(review.criteria.task.score).toBeNull();
    expect(review.criteria.grammar.score).toBe(1);
    expect(result.submission.score).toBeGreaterThan(0.5);
    expect(result.modelAnswer).toContain("Hi Tom");

    // An autosave that left before the submission ended does not reopen a draft with the same text.
    expect(await saveWritingDraft(db(), user, TASK, fixedText)).toEqual({ saved: false });
    const drafts = await db().select().from(s.writingSubmissions).where(and(eq(s.writingSubmissions.userId, user.id), eq(s.writingSubmissions.status, "draft")));
    expect(drafts).toHaveLength(0);

    // The learner model learns from the first, unaided draft.
    const errors = await db().select().from(s.errorPatterns).where(eq(s.errorPatterns.userId, user.id));
    expect(errors.reduce((a, e) => a + e.occurrences, 0)).toBe(3);
    expect(new Set(errors.map((e) => e.topic))).toEqual(new Set(["en.writing.grammar", "en.writing.spelling"]));
    const skill = await db().query.skillScores.findFirst({ where: and(eq(s.skillScores.userId, user.id), eq(s.skillScores.skill, "writing")) });
    expect(skill).toBeTruthy();

    const analysis = await writingAnalysis(db(), user, "en");
    expect(analysis.texts).toBe(1);
    expect(analysis.selfCorrectionRate).toBeCloseTo(2 / 3, 2);
  });

  it("scores against five criteria when the AI reviews the final text, and records its use", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    const ai = new FakeReviewer();
    const result = await submitWriting(db(), user, TASK, DRAFT, { provider: ai });
    expect(ai.calls).toEqual(["writing_final_review"]);
    const review = result.submission.review!;
    expect(review).toMatchObject({ ai: true, levelShown: "A2", priorities: ["Past simple dei verbi irregolari"] });
    expect(review.criteria.task.score).toBe(0.8);
    // 0.25·0.8 + 0.2·0.8 + 0.2·0.6 + 0.25·0.6 + 0.1·1 = 0.73
    expect(result.submission.score).toBe(0.73);
    // After submission every remaining error comes with its correction.
    expect(result.submission.issues.every((i) => i.correction !== null)).toBe(true);
    expect(await aiCalls(user.id)).toBe(1);
  });

  it("falls back to the automatic review when the daily AI budget is spent", async () => {
    process.env.AI_DAILY_LIMIT = "1";
    const user = await newUser();
    await enroll(db(), user, "en");
    const ai = new FakeReviewer();
    await checkWriting(db(), user, TASK, DRAFT, ai);
    const result = await submitWriting(db(), user, TASK, DRAFT, { provider: ai });
    expect(ai.calls).toEqual(["writing_check"]);
    expect(result.submission.review!.ai).toBe(false);
    expect(result.notes.join(" ")).toMatch(/Limite giornaliero/);
    expect(await aiCalls(user.id)).toBe(1);
  });

  it("hides the model answer in exam mode", async () => {
    const user = await newUser();
    await enroll(db(), user, "en");
    const result = await submitWriting(db(), user, TASK, DRAFT, { provider: null, mode: "exam" });
    expect(result.modelAnswer).toBeNull();
  });
});
