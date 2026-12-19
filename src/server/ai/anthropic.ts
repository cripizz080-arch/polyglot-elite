/** Claude adapter (official SDK, structured outputs, server-side refusal fallback). */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { AiError, tutorTurnSchema, type ChatMessage, type StructuredRequest, type TutorProvider, type TutorTurn } from "./types";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export class AnthropicTutor implements TutorProvider {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(
    readonly model: string,
    private effort: Effort = "low",
    apiKey?: string,
  ) {
    // Credentials come from the environment (ANTHROPIC_API_KEY) — never from the browser.
    this.client = new Anthropic(apiKey ? { apiKey } : {});
  }

  generateTurn({ system, messages }: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    return this.generateStructured({ system, messages, schema: tutorTurnSchema, schemaName: "tutor_turn" });
  }

  async generateStructured<S extends z.ZodType>({ system, messages, schema, maxTokens }: StructuredRequest<S>): Promise<z.infer<S>> {
    try {
      const response = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: maxTokens ?? 8000,
        // If a safety classifier declines, the API retries on a fallback model it picks.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        messages,
        output_config: { effort: this.effort, format: betaZodOutputFormat(schema) },
      });
      if (response.stop_reason === "refusal") throw new AiError("refused", "Il modello ha rifiutato di rispondere a questo messaggio.");
      if (response.stop_reason === "max_tokens") throw new AiError("invalid_output", "Risposta troppo lunga: riprova con un messaggio più breve.");
      if (!response.parsed_output) throw new AiError("invalid_output", "Il servizio AI ha prodotto una risposta non valida.");
      return response.parsed_output as z.infer<S>;
    } catch (err) {
      if (err instanceof AiError) throw err;
      if (err instanceof Anthropic.AuthenticationError) throw new AiError("not_configured", "Chiave API Anthropic non valida.");
      if (err instanceof Anthropic.RateLimitError) throw new AiError("upstream", "Troppe richieste al servizio AI: riprova tra poco.");
      if (err instanceof Anthropic.APIError) throw new AiError("upstream", `Errore del servizio AI (${err.status ?? "rete"}).`);
      throw err;
    }
  }
}
