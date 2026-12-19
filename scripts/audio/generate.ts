/**
 * Renders the audio of the Listening Lab and of the Speaking Studio (questions, opening lines,
 * model readings) and updates each course's audio manifest.
 *
 *   npm run audio:generate                 every listening whose audio is missing or stale
 *   npm run audio:generate -- --lang es    one language
 *   npm run audio:generate -- --force      re-render everything
 *   npm run audio:generate -- --no-check   skip the Whisper intelligibility check (faster)
 *
 * Content authors only: needs `npm run audio:setup` (Piper voices + faster-whisper in .venv-tts)
 * and ffmpeg. The app and CI never synthesise audio: they serve the committed MP3 files and the
 * validation compares the manifest with the script.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { COURSES } from "@/content/registry";
import { compileCourse } from "@/content/compile";
import { listeningAudioHash, loadAudioManifest, manifestPath, PUBLIC_DIR, AUDIO_PIPELINE_VERSION, speakingAudioKey, speakingAudioScript, type AudioManifest, type ListeningAudio } from "@/content/listening-audio";
import type { Listening } from "@/content/types";
import { PACE_LENGTH_SCALE, PAUSE_MS, VOICES, type VoiceKey } from "@/content/voices";

const args = process.argv.slice(2);
const only = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;
const force = args.includes("--force");
const withCheck = !args.includes("--no-check");
const PYTHON = process.env.AUDIO_PYTHON ?? ".venv-tts/bin/python";
const VOICES_DIR = process.env.PIPER_VOICES_DIR ?? ".cache/piper/voices";
const WHISPER_MODEL = process.env.WHISPER_MODEL ?? "small";
const RECORDINGS_DIR = "content-audio";

if (!existsSync(PYTHON)) {
  console.error(`No Python environment for audio at ${PYTHON}: run npm run audio:setup first.`);
  process.exit(1);
}

let failed = false;
for (const def of COURSES) {
  if (only && def.code !== only) continue;
  const c = compileCourse(def);
  const code = c.course.code;
  /** Everything with audio: listenings, and speaking tasks whose prompts are heard. */
  type Unit = Pick<Listening, "lines" | "speakers" | "pace" | "audio"> & { key: string };
  const units: Unit[] = [
    ...c.listenings.map((l) => ({ ...l, key: l.id.slice(`${code}.l.`.length) })),
    ...c.speakingTasks.flatMap((t) => {
      const script = speakingAudioScript(t);
      return script ? [{ ...script, key: speakingAudioKey(t.id.slice(`${code}.s.`.length)) }] : [];
    }),
  ];
  if (units.length === 0) continue;
  const manifest: AudioManifest = loadAudioManifest(code) ?? { generator: {}, audio: {} };
  const localId = (l: Unit) => l.key;

  const stale = units.filter((l) => {
    const a = manifest.audio[localId(l)];
    return force || !a || a.hash !== listeningAudioHash(l) || !existsSync(join(PUBLIC_DIR, a.file)) || (withCheck && !a.check);
  });
  console.log(`[${code}] ${units.length} audio items (${c.listenings.length} listenings), ${stale.length} to render`);

  if (stale.length) {
    const jobs = stale.map((l) => {
      const hash = listeningAudioHash(l);
      const file = `/audio/${code}/${localId(l)}.${hash.slice(0, 8)}.mp3`;
      const common = { id: localId(l), out: join(PUBLIC_DIR, file), texts: l.lines.map((x) => x.text), language: code, check: withCheck, whisperModel: WHISPER_MODEL };
      if (l.audio.kind === "recording") return { ...common, recording: join(RECORDINGS_DIR, code, l.audio.file), timings: l.audio.timings, file, hash };
      const voiceOf = new Map(l.speakers.map((s) => [s.id, VOICES[s.voice as VoiceKey]]));
      const lines = l.lines.map((x, i) => {
        const v = voiceOf.get(x.speaker)!;
        return {
          text: x.text,
          model: v.model,
          speaker: "speaker" in v ? v.speaker : null,
          lengthScale: PACE_LENGTH_SCALE[l.pace],
          pauseMs: i > 0 && l.lines[i - 1]!.speaker === x.speaker ? PAUSE_MS.sameSpeaker : PAUSE_MS.newSpeaker,
        };
      });
      for (const ln of lines) if (!existsSync(join(VOICES_DIR, ln.model, `${ln.model}.onnx`))) throw new Error(`Voice ${ln.model} not downloaded: run npm run audio:setup`);
      return { ...common, lines, file, hash };
    });
    mkdirSync(".cache/audio", { recursive: true });
    const jobsFile = join(".cache/audio", `jobs-${code}.json`);
    const resultsFile = join(".cache/audio", `results-${code}.json`);
    writeFileSync(jobsFile, JSON.stringify({ voicesDir: VOICES_DIR, jobs }));
    const run = spawnSync(PYTHON, ["-I", "scripts/audio/render.py", jobsFile, resultsFile], {
      stdio: "inherit",
      // The Whisper model is downloaded once (audio:setup); afterwards rendering never touches the network.
      env: { ...process.env, HF_HOME: process.env.HF_HOME ?? join(process.cwd(), ".cache/hf"), HF_HUB_OFFLINE: "1" },
    });
    if (run.status !== 0) {
      console.error(`[${code}] rendering failed`);
      failed = true;
      continue;
    }
    const results = JSON.parse(readFileSync(resultsFile, "utf8")) as Record<string, Omit<ListeningAudio, "hash" | "file" | "engine">>;
    for (const job of jobs) {
      const r = results[job.id]!;
      const l = stale.find((x) => localId(x) === job.id)!;
      const engine =
        l.audio.kind === "recording"
          ? `registrazione: ${l.audio.author}`
          : `piper-tts 1.9 · ${[...new Set(l.speakers.map((s) => VOICES[s.voice as VoiceKey].model))].join(", ")}`;
      manifest.audio[job.id] = { hash: job.hash, file: job.file, durationMs: r.durationMs, lines: r.lines, engine, check: r.check };
      const worst = r.check ? ` · recogniser WER ${r.check.wer.toFixed(3)}` : "";
      console.log(`  ✓ ${job.id} ${(r.durationMs / 1000).toFixed(1)} s${worst}`);
    }
  }

  // Forget items that no longer exist and delete audio files nobody references.
  const ids = new Set(units.map(localId));
  for (const id of Object.keys(manifest.audio)) if (!ids.has(id)) delete manifest.audio[id];
  const dir = join(PUBLIC_DIR, "audio", code);
  const keep = new Set(Object.values(manifest.audio).map((a) => a.file.split("/").pop()));
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (!keep.has(f)) rmSync(join(dir, f));

  manifest.generator = { pipeline: AUDIO_PIPELINE_VERSION, tts: "piper-tts 1.9.2", check: `faster-whisper ${WHISPER_MODEL}`, encoder: "ffmpeg libmp3lame 56 kbps mono" };
  const sorted = Object.fromEntries(Object.entries(manifest.audio).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(manifestPath(code), JSON.stringify({ generator: manifest.generator, audio: sorted }, null, 1) + "\n");
}
if (failed) process.exit(1);
