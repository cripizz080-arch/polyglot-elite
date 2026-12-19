import { browserTranscriptSchema, MAX_AUDIO_BYTES, submitSpeakingTurn } from "@/server/services/speaking";
import { authedRaw, HttpError } from "@/server/http/handler";

/**
 * POST — one recorded answer. Body: the recording itself (Content-Type audio/…, at most 15 MB),
 * transcribed on the server and never stored; or JSON {transcript, durationSec} when the browser
 * did the recognition (no server recogniser configured).
 */
export const POST = authedRaw<{ sid: string }>(async ({ db, user, params, req }) => {
  const type = req.headers.get("content-type") ?? "";
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_AUDIO_BYTES) throw new HttpError(413, "too_large", "Registrazione troppo lunga.");
  if (type.startsWith("audio/") || type.startsWith("video/webm")) {
    const audio = new Uint8Array(await req.arrayBuffer());
    if (audio.byteLength > MAX_AUDIO_BYTES) throw new HttpError(413, "too_large", "Registrazione troppo lunga.");
    return submitSpeakingTurn(db, user, params.sid, { audio, mime: type.split(";")[0]! });
  }
  if (type.startsWith("application/json")) {
    const text = await req.text();
    if (text.length > 16_000) throw new HttpError(413, "too_large", "Richiesta troppo grande.");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new HttpError(400, "bad_json", "JSON non valido.");
    }
    return submitSpeakingTurn(db, user, params.sid, browserTranscriptSchema.parse(body));
  }
  throw new HttpError(415, "unsupported_media", "Invia una registrazione audio oppure la trascrizione in JSON.");
});
