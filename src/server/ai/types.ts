/** Provider-independent contract for the AI tutor. */
import { z } from "zod";

export const tutorTurnSchema = z.object({
  reply: z.string().describe("The tutor's next message, written in the target language at the learner's level."),
  analysis: z.object({
    corrections: z
      .array(
        z.object({
          type: z
            .enum(["grammar", "morphology", "syntax", "lexical", "semantic", "pragmatic", "spelling", "phonetic", "register", "naturalness"])
            .describe("naturalness = grammatically correct but not what a native speaker would say."),
          original: z.string().describe("The exact fragment the learner wrote."),
          corrected: z.string().describe("The corrected fragment."),
          explanation: z.string().describe("What does not work and WHY, in the learner's native language."),
          rule: z.string().describe("The linguistic rule or mechanism involved (short)."),
          alternatives: z.array(z.string()).describe("0-3 other correct ways to say it."),
          avoidTip: z.string().describe("How to avoid repeating this mistake (one sentence)."),
        }),
      )
      .describe("Mistakes in the learner's LAST message only. Empty if there are none."),
    betterVersion: z.string().nullable().describe("A more natural version of the learner's whole last message, or null if it was already natural."),
    vocabularyTips: z.array(z.string()).describe("0-3 useful words or expressions related to the topic, with translation."),
    nextStepHint: z.string().nullable().describe("Optional short suggestion (native language) for what to practise next."),
  }),
});
export type TutorTurn = z.infer<typeof tutorTurnSchema>;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface StructuredRequest<S extends z.ZodType> {
  system: string;
  messages: ChatMessage[];
  /** Zod schema the output must satisfy (sent to the provider as a JSON schema, then re-validated). */
  schema: S;
  /** Short identifier for the schema (OpenAI-compatible APIs require a name). */
  schemaName: string;
  maxTokens?: number;
}

/**
 * Provider-independent LLM contract. Every AI feature (tutor, writing and speaking evaluation,
 * exam rubrics) goes through `generateStructured`, so swapping provider or model never touches
 * the features themselves.
 */
export interface TutorProvider {
  readonly name: string;
  readonly model: string;
  generateTurn(input: { system: string; messages: ChatMessage[] }): Promise<TutorTurn>;
  generateStructured<S extends z.ZodType>(input: StructuredRequest<S>): Promise<z.infer<S>>;
}
export type AiProvider = TutorProvider;

export class AiError extends Error {
  constructor(
    public code: "not_configured" | "refused" | "invalid_output" | "upstream" | "rate_limited",
    message: string,
  ) {
    super(message);
  }
}
