/**
 * Server-side speech recognition for the Speaking Studio and oral exams.
 *
 * Providers (chosen by environment variables, never exposed to the browser):
 *  - local: the faster-whisper service in scripts/services/stt (STT_URL, optional STT_TOKEN).
 *    Gives word timings AND per-word confidence, used for the pronunciation indicators.
 *  - openai: an OpenAI-compatible /audio/transcriptions endpoint (STT_PROVIDER=openai with
 *    OPENAI_API_KEY, optional OPENAI_BASE_URL, OPENAI_STT_MODEL). Word timings, no confidence.
 * Without either, speaking tasks fall back to the browser's own recogniser, which gives only
 * the text: the Speaking Studio states which measures are then missing.
 */

export interface TranscriptWord {
  w: string;
  start: number;
  end: number;
  /** Recogniser confidence 0..1, or null when the provider does not give it. */
  p: number | null;
}

export interface Transcript {
  text: string;
  language: string;
  /** Length of the recording in seconds. */
  duration: number;
  /** Language the learner actually spoke, when the provider identifies it. */
  detectedLanguage: string | null;
  detectedProbability: number | null;
  words: TranscriptWord[];
  engine: string;
}

export class SttError extends Error {
  constructor(
    public code: "not_configured" | "bad_audio" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

type Transcriber = (audio: Uint8Array, mime: string, language: string) => Promise<Transcript>;
let override: Transcriber | null | undefined;
/** Test hook: inject a fake recogniser (null = none configured, undefined = real config). */
export function setTranscriberForTests(t: Transcriber | null | undefined) {
  override = t;
}

export function sttProvider(): "local" | "openai" | "fake" | null {
  if (override !== undefined) return override ? "fake" : null;
  if (process.env.STT_PROVIDER === "openai" && (process.env.OPENAI_API_KEY || process.env.OPENAI_BASE_URL)) return "openai";
  if (process.env.STT_URL) return "local";
  return null;
}

async function local(audio: Uint8Array, mime: string, language: string): Promise<Transcript> {
  const base = process.env.STT_URL!.replace(/\/$/, "");
  const res = await fetch(`${base}/v1/transcribe?language=${encodeURIComponent(language)}`, {
    method: "POST",
    headers: { "content-type": mime || "application/octet-stream", ...(process.env.STT_TOKEN ? { authorization: `Bearer ${process.env.STT_TOKEN}` } : {}) },
    body: audio as unknown as BodyInit,
    signal: AbortSignal.timeout(120_000),
  }).catch(() => {
    throw new SttError("upstream", "Il servizio di riconoscimento vocale non è raggiungibile.");
  });
  if (res.status === 422 || res.status === 400) throw new SttError("bad_audio", "Non riesco a leggere questa registrazione: riprova.");
  if (!res.ok) throw new SttError("upstream", `Il riconoscimento vocale ha risposto con un errore (${res.status}).`);
  return (await res.json()) as Transcript;
}

async function openai(audio: Uint8Array, mime: string, language: string): Promise<Transcript> {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_STT_MODEL || "whisper-1";
  const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") || mime.includes("m4a") ? "m4a" : mime.includes("wav") ? "wav" : "webm";
  const form = new FormData();
  form.set("file", new Blob([audio as unknown as BlobPart], { type: mime }), `speech.${ext}`);
  form.set("model", model);
  form.set("language", language);
  form.set("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");
  const res = await fetch(`${base}/audio/transcriptions`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY ?? "none"}` },
    body: form,
    signal: AbortSignal.timeout(120_000),
  }).catch(() => {
    throw new SttError("upstream", "Il servizio di riconoscimento vocale non è raggiungibile.");
  });
  if (res.status === 400) throw new SttError("bad_audio", "Non riesco a leggere questa registrazione: riprova.");
  if (!res.ok) throw new SttError("upstream", `Il riconoscimento vocale ha risposto con un errore (${res.status}).`);
  const body = (await res.json()) as { text: string; duration?: number; words?: { word: string; start: number; end: number }[] };
  return {
    text: body.text.trim(),
    language,
    duration: body.duration ?? body.words?.at(-1)?.end ?? 0,
    detectedLanguage: null,
    detectedProbability: null,
    words: (body.words ?? []).map((w) => ({ w: w.word.trim(), start: w.start, end: w.end, p: null })),
    engine: `openai ${model}`,
  };
}

export async function transcribe(audio: Uint8Array, mime: string, language: string): Promise<Transcript> {
  if (override) return override(audio, mime, language);
  const provider = sttProvider();
  if (provider === "local") return local(audio, mime, language);
  if (provider === "openai") return openai(audio, mime, language);
  throw new SttError("not_configured", "Il riconoscimento vocale sul server non è configurato.");
}
