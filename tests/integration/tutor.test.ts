/** AI tutor service with a fake provider (no network, no API key). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import type { TutorProvider, TutorTurn, ChatMessage } from "@/server/ai";
import { AiError } from "@/server/ai";
import { createConversation, sendTutorMessage, getConversation, buildSystemPrompt } from "@/server/services/tutor";
import { skipPlacement } from "@/server/services/placement";
import { db, newUser, resetLearnerData, s } from "./helpers";

beforeAll(resetLearnerData);
afterAll(closeDb);

class FakeTutor implements TutorProvider {
  readonly name = "fake";
  readonly model = "fake-1";
  calls: { system: string; messages: ChatMessage[] }[] = [];
  async generateTurn(input: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    this.calls.push(input);
    return {
      reply: "¡Muy bien! ¿De dónde eres?",
      analysis: {
        corrections: [{ type: "grammar", original: "yo es Ana", corrected: "yo soy Ana", explanation: "Con «yo» il verbo ser fa «soy».", rule: "Coniugazione di ser al presente", alternatives: ["soy Ana", "me llamo Ana"], avoidTip: "Ripassa la tabella di ser." }],
        betterVersion: "Me llamo Ana.",
        vocabularyTips: [],
        nextStepHint: null,
      },
    };
  }
  async generateStructured(): Promise<never> {
    throw new Error("not used by the tutor");
  }
}

describe("tutor", () => {
  it("is honest when no provider is configured", async () => {
    const user = await newUser();
    await skipPlacement(db(), user, "es");
    const conv = await createConversation(db(), user, { languageCode: "es", mode: "free" });
    await expect(sendTutorMessage(db(), user, conv.id, "hola", null)).rejects.toBeInstanceOf(AiError);
    // nothing is stored when the tutor could not answer
    const found = await getConversation(db(), user.id, conv.id);
    expect(found!.messages).toHaveLength(0);
  });

  it("stores the exchange, records corrections as recurring errors and adapts the prompt", async () => {
    const user = await newUser("Ana");
    await skipPlacement(db(), user, "es");
    const fake = new FakeTutor();
    const conv = await createConversation(db(), user, { languageCode: "es", mode: "roleplay", scenario: "Ordinare al ristorante" });
    expect(conv.level).toBe("A0");

    const r = await sendTutorMessage(db(), user, conv.id, "Hola, yo es Ana", fake);
    expect(r.assistantMessage.content).toContain("Muy bien");
    expect(r.userMessage.analysis?.corrections[0]?.corrected).toBe("yo soy Ana");
    expect(fake.calls[0]!.system).toMatch(/A0|beginner/i);
    expect(fake.calls[0]!.system).toContain("Ordinare al ristorante");

    const errors = await db().select().from(s.errorPatterns).where(eq(s.errorPatterns.userId, user.id));
    expect(errors.some((e) => e.topic === "es.tutor.grammar")).toBe(true);

    // The second turn carries the history; once the error repeats, the tutor is told about it.
    await sendTutorMessage(db(), user, conv.id, "Soy de Italia", fake);
    expect(fake.calls[1]!.messages.length).toBe(3);
    expect(fake.calls[1]!.system).not.toContain("yo soy Ana");
    await sendTutorMessage(db(), user, conv.id, "Me gusta la pizza", fake);
    expect(fake.calls[2]!.system).toContain("yo soy Ana");

    // Another user cannot read or write this conversation.
    const other = await newUser();
    expect(await getConversation(db(), other.id, conv.id)).toBeNull();
    await expect(sendTutorMessage(db(), other, conv.id, "hola", fake)).rejects.toMatchObject({ code: "not_found" });
  });

  it("requires enrollment", async () => {
    const user = await newUser();
    await expect(createConversation(db(), user, { languageCode: "es", mode: "free" })).rejects.toMatchObject({ code: "forbidden" });
  });

  it("builds immersion prompts without native-language explanations", () => {
    const base = {
      targetLanguage: "spagnolo",
      targetLanguageNative: "español",
      nativeLanguage: "Italian",
      level: "B2" as const,
      scenario: null,
      learnerName: "Ana",
      recurringErrors: [],
      weakTopics: [],
      grammarFeatures: [],
    };
    const imm = buildSystemPrompt({ ...base, mode: "immersion" });
    const free = buildSystemPrompt({ ...base, mode: "free" });
    expect(imm).not.toEqual(free);
    expect(imm.toLowerCase()).toContain("only");
  });
});
