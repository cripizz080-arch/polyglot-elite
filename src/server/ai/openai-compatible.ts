/**
 * Adapter for OpenAI-compatible chat-completion endpoints (OpenAI, or a self-hosted
 * server such as Ollama/vLLM via OPENAI_BASE_URL). Uses JSON-schema response format.
 */
import { z } from "zod";
import { AiError, tutorTurnSchema, type ChatMessage, type StructuredRequest, type TutorProvider, type TutorTurn } from "./types";

export class OpenAICompatibleTutor implements TutorProvider {
  readonly name = "openai-compatible";
  constructor(
    readonly model: string,
    private apiKey: string,
    private baseUrl = "https://api.openai.com/v1",
  ) {}

  generateTurn({ system, messages }: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    return this.generateStructured({ system, messages, schema: tutorTurnSchema, schemaName: "tutor_turn" });
  }

  async generateStructured<S extends z.ZodType>({ system, messages, schema, schemaName, maxTokens }: StructuredRequest<S>): Promise<z.infer<S>> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "system", content: system }, ...messages],
        ...(maxTokens ? { max_completion_tokens: maxTokens } : {}),
        response_format: { type: "json_schema", json_schema: { name: schemaName, strict: true, schema: z.toJSONSchema(schema) } },
      }),
      signal: AbortSignal.timeout(120_000),
    }).catch(() => {
      throw new AiError("upstream", "Servizio AI non raggiungibile.");
    });
    if (res.status === 401) throw new AiError("not_configured", "Chiave API non valida.");
    if (!res.ok) throw new AiError("upstream", `Errore del servizio AI (${res.status}).`);
    const body = (await res.json()) as { choices?: { message?: { content?: string; refusal?: string } }[] };
    const msg = body.choices?.[0]?.message;
    if (msg?.refusal) throw new AiError("refused", "Il modello ha rifiutato di rispondere.");
    try {
      return schema.parse(JSON.parse(msg?.content ?? "")) as z.infer<S>;
    } catch {
      throw new AiError("invalid_output", "Il servizio AI ha prodotto una risposta non valida.");
    }
  }
}
