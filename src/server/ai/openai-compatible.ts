/**
 * Adapter for OpenAI-compatible chat-completion endpoints (OpenAI, or a self-hosted
 * server such as Ollama/vLLM via OPENAI_BASE_URL). Uses JSON-schema response format.
 */
import { z } from "zod";
import { AiError, tutorTurnSchema, type ChatMessage, type TutorProvider, type TutorTurn } from "./types";

export class OpenAICompatibleTutor implements TutorProvider {
  readonly name = "openai-compatible";
  constructor(
    readonly model: string,
    private apiKey: string,
    private baseUrl = "https://api.openai.com/v1",
  ) {}

  async generateTurn({ system, messages }: { system: string; messages: ChatMessage[] }): Promise<TutorTurn> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "system", content: system }, ...messages],
        response_format: { type: "json_schema", json_schema: { name: "tutor_turn", strict: true, schema: z.toJSONSchema(tutorTurnSchema) } },
      }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => {
      throw new AiError("upstream", "Servizio AI non raggiungibile.");
    });
    if (res.status === 401) throw new AiError("not_configured", "Chiave API non valida.");
    if (!res.ok) throw new AiError("upstream", `Errore del servizio AI (${res.status}).`);
    const body = (await res.json()) as { choices?: { message?: { content?: string; refusal?: string } }[] };
    const msg = body.choices?.[0]?.message;
    if (msg?.refusal) throw new AiError("refused", "Il modello ha rifiutato di rispondere.");
    try {
      return tutorTurnSchema.parse(JSON.parse(msg?.content ?? ""));
    } catch {
      throw new AiError("invalid_output", "Il tutor ha prodotto una risposta non valida.");
    }
  }
}
