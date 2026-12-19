"""
Renders Listening Lab audio (called by scripts/audio/generate.ts, never by the app).

Input: a JSON file with jobs. For each listening it
  1. synthesises every line with its speaker's Piper voice (or cuts an existing recording by its
     timings), joins the lines with short pauses and encodes one MP3;
  2. transcribes every line back with Whisper (faster-whisper) and computes the word error rate
     against the script: an automatic check that each voice really says what the script says.

Output: a JSON file with duration, line timings and the check, per listening.

Usage: python -I scripts/audio/render.py jobs.json results.json
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import wave

import numpy as np

RATE = 22050  # output sample rate (Hz)
LEAD_MS = 300  # silence before the first and after the last line
SENTENCE_PAUSE_MS = 220  # silence between two sentences of one line
TRIES = 3  # renders of a line, at most, when the recogniser check is on
GOOD_LINE_WER = 0.1  # a take this clear is kept without trying again


def resample(x: np.ndarray, src: int, dst: int) -> np.ndarray:
    if src == dst or len(x) == 0:
        return x
    n = int(round(len(x) * dst / src))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


_voices = {}


def voice(voices_dir: str, model: str):
    from piper_tts import PiperVoice

    if model not in _voices:
        _voices[model] = PiperVoice.load(os.path.join(voices_dir, model, f"{model}.onnx"))
    return _voices[model]


def synth(voices_dir: str, line: dict) -> np.ndarray:
    from piper_tts import SynthesisConfig

    v = voice(voices_dir, line["model"])
    cfg = SynthesisConfig(speaker_id=line.get("speaker"), length_scale=line["lengthScale"])
    # Piper yields one chunk per sentence: leave a short breath between sentences of the same line.
    breath = np.zeros(int(v.config.sample_rate * SENTENCE_PAUSE_MS / 1000), dtype=np.float32)
    chunks = []
    for c in v.synthesize(line["text"], syn_config=cfg):
        if chunks:
            chunks.append(breath)
        chunks.append(c.audio_float_array)
    audio = np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.float32)
    return resample(audio, v.config.sample_rate, RATE)


def read_audio(path: str) -> np.ndarray:
    """Decodes any audio file to mono float32 at RATE with ffmpeg."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def encode_mp3(audio: np.ndarray, out: str) -> None:
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        path = tmp.name
    try:
        pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
        with wave.open(path, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(pcm.tobytes())
        # Mono MP3 at 56 kbps: clear speech, plays in every browser, about 7 KB per second.
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", path, "-codec:a", "libmp3lame", "-b:a", "56k", "-ac", "1", out],
            check=True,
        )
    finally:
        os.unlink(path)


def words(text: str, lang: str) -> list:
    """Normalised words for the comparison. The recogniser writes numbers as digits ("28 €"):
    they are spelled out in the language, so "veintiocho" and "28" count as the same word."""
    from num2words import num2words

    t = re.sub(r"\d+", lambda m: f" {num2words(int(m.group()), lang=lang)} ", text)
    t = re.sub(r"[€$£%]", " ", t)
    t = unicodedata.normalize("NFC", t).lower()
    if lang == "ru":
        t = t.replace("ё", "е")
    t = t.replace("’", "'")
    return re.findall(r"[\w']+", t)


def wer(ref: list, hyp: list) -> float:
    if not ref:
        return 0.0 if not hyp else 1.0
    d = list(range(len(hyp) + 1))
    for i in range(1, len(ref) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(hyp) + 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (ref[i - 1] != hyp[j - 1]))
            prev = cur
    return d[len(hyp)] / len(ref)


_whisper = None


def check(audio: np.ndarray, timings: list, texts: list, lang: str, model_name: str, context: str = None) -> dict:
    global _whisper
    from faster_whisper import WhisperModel

    if _whisper is None:
        _whisper = WhisperModel(model_name, device="cpu", compute_type="int8")
    lines, errs, total = [], 0.0, 0
    for i, ((s, e), text) in enumerate(zip(timings, texts)):
        seg = resample(audio[int(s * RATE / 1000): int(e * RATE / 1000)], RATE, 16000)
        # The previous line of the script is given as context, as a listener would have it; the line
        # itself never is, so the check cannot be steered towards the expected words.
        prompt = texts[i - 1] if i > 0 else context
        segments, _ = _whisper.transcribe(seg, language=lang, beam_size=5, condition_on_previous_text=False, initial_prompt=prompt)
        heard = " ".join(x.text.strip() for x in segments).strip()
        ref = words(text, lang)
        w = wer(ref, words(heard, lang))
        errs += w * len(ref)
        total += len(ref)
        lines.append({"line": i, "wer": round(w, 3), "heard": heard})
    return {"engine": f"faster-whisper {model_name}", "wer": round(errs / max(total, 1), 3), "lines": lines}


def line_wer(audio: np.ndarray, texts: list, i: int, lang: str, model_name: str) -> tuple:
    c = check(audio, [[0, round(len(audio) * 1000 / RATE)]], [texts[i]], lang, model_name, context=texts[i - 1] if i > 0 else None)
    return c["lines"][0]["wer"], c


def render(job: dict, voices_dir: str) -> dict:
    lang, model_name = job["language"], job.get("whisperModel", "small")
    if "recording" in job:
        audio = read_audio(job["recording"])
        timings = job["timings"]
    else:
        parts, timings, pos = [], [], LEAD_MS * RATE // 1000
        parts.append(np.zeros(pos, dtype=np.float32))
        for k, line in enumerate(job["lines"]):
            if k > 0:
                gap = np.zeros(line["pauseMs"] * RATE // 1000, dtype=np.float32)
                parts.append(gap)
                pos += len(gap)
            # Piper samples its prosody at random, so two renders of a line differ. With the check on,
            # a line the recogniser does not understand well is rendered again (up to TRIES times)
            # and the clearest take is kept.
            best, best_wer = None, 2.0
            for _ in range(TRIES if job.get("check") else 1):
                a = synth(voices_dir, line)
                if not job.get("check"):
                    best = a
                    break
                w, _ = line_wer(a, job["texts"], k, lang, model_name)
                if w < best_wer:
                    best, best_wer = a, w
                if w <= GOOD_LINE_WER:
                    break
            timings.append([round(pos * 1000 / RATE), round((pos + len(best)) * 1000 / RATE)])
            parts.append(best)
            pos += len(best)
        parts.append(np.zeros(LEAD_MS * RATE // 1000, dtype=np.float32))
        audio = np.concatenate(parts)
    encode_mp3(audio, job["out"])
    result = {"durationMs": round(len(audio) * 1000 / RATE), "lines": timings, "check": None}
    if job.get("check"):
        # The final check runs on the finished audio, line by line, as the learner will hear it.
        result["check"] = check(audio, timings, job["texts"], lang, model_name)
    return result


def main() -> None:
    spec = json.load(open(sys.argv[1], encoding="utf-8"))
    results = {}
    for job in spec["jobs"]:
        print(f"  {job['id']}", flush=True)
        results[job["id"]] = render(job, spec["voicesDir"])
    json.dump(results, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)


if __name__ == "__main__":
    main()
