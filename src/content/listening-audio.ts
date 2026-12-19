/**
 * Audio of the Listening Lab: the manifest written by `npm run audio:generate`.
 *
 * Each listening is rendered once, offline, into one compressed file under `public/audio/<lang>/`.
 * The manifest (`src/content/languages/<lang>/listening-audio.json`, committed with the content)
 * records, for every listening:
 *   - the fingerprint of what was rendered (text, voices, pace), so validation fails when a line
 *     or a voice changes and the audio is stale;
 *   - where each line starts and ends, for subtitles, line replay and dictations;
 *   - an automatic intelligibility check: the file is transcribed back with a speech recogniser
 *     (Whisper) and compared with the script. A voice that garbles a word shows up here.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PACE_LENGTH_SCALE, PAUSE_MS, VOICES, type VoiceKey } from "./voices";
import type { Listening, SpeakingTask } from "./types";

export interface LineCheck {
  line: number;
  /** Word error rate of the recogniser's transcript against the line (0 = identical). */
  wer: number;
  heard: string;
}

export interface ListeningAudio {
  hash: string;
  /** Public URL of the file, e.g. /audio/es/en-la-estacion.3f2a9c1b.mp3 */
  file: string;
  durationMs: number;
  /** [start, end] of every line in milliseconds. */
  lines: [number, number][];
  /** How the audio was made: TTS engine and voices, or the recording's credit. */
  engine: string;
  check: { engine: string; wer: number; lines: LineCheck[] } | null;
}

export interface AudioManifest {
  generator: Record<string, string>;
  audio: Record<string, ListeningAudio>;
}

/** Bump when the rendering pipeline changes in a way that alters the audio. */
export const AUDIO_PIPELINE_VERSION = "1";

/**
 * Fingerprint of everything that determines a listening's audio. Translations and tasks are not
 * part of it: editing them never requires new audio.
 */
export function listeningAudioHash(l: Pick<Listening, "lines" | "speakers" | "pace" | "audio">): string {
  const voiceOf = new Map(l.speakers.map((s) => [s.id, s.voice]));
  const render =
    l.audio.kind === "recording"
      ? { recording: l.audio.file, timings: l.audio.timings }
      : {
          pace: PACE_LENGTH_SCALE[l.pace],
          pause: PAUSE_MS,
          lines: l.lines.map((x) => {
            const v = VOICES[voiceOf.get(x.speaker) as VoiceKey] as (typeof VOICES)[VoiceKey] | undefined;
            return [x.speaker, v ? `${v.model}#${"speaker" in v ? v.speaker : ""}` : "?", x.text];
          }),
        };
  return createHash("sha1").update(JSON.stringify({ v: AUDIO_PIPELINE_VERSION, render })).digest("hex").slice(0, 16);
}

const ROOT = join(process.cwd(), "src", "content", "languages");
export const PUBLIC_DIR = join(process.cwd(), "public");

export function manifestPath(code: string): string {
  return join(ROOT, code, "listening-audio.json");
}

export function loadAudioManifest(code: string): AudioManifest | null {
  const p = manifestPath(code);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8")) as AudioManifest;
}

/** Thresholds of the intelligibility check (Whisper round trip). */
export const WER_MAX_LISTENING = 0.15;
export const WER_WARN_LINE = 0.3;

/** Manifest key of a speaking task's audio (the same manifest as the listenings). */
export const speakingAudioKey = (localId: string) => `speak-${localId}`;

/** Splits a text into sentences (for the model reading of read-aloud tasks, one line per sentence). */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * What a learner hears in a speaking task, as a one-voice script rendered like a listening:
 * the questions (answer), the AI's opening line (roleplay) or the model reading, sentence by
 * sentence (read_aloud). Null for tasks without audio.
 */
export function speakingAudioScript(t: Pick<SpeakingTask, "kind" | "text" | "questions" | "roleplay" | "voice">): Pick<Listening, "lines" | "speakers" | "pace" | "audio"> | null {
  const texts = t.kind === "answer" ? t.questions.map((q) => q.text) : t.kind === "roleplay" && t.roleplay ? [t.roleplay.opening] : t.kind === "read_aloud" && t.text ? splitSentences(t.text) : [];
  if (texts.length === 0) return null;
  return {
    speakers: [{ id: "v", name: "", voice: t.voice }],
    lines: texts.map((text) => ({ speaker: "v", text, translation: { it: "-" } })),
    pace: "natural",
    audio: { kind: "tts" },
  };
}
