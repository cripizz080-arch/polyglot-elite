"""
Speech-to-text service for Polyglot Elite (Speaking Studio, oral exams).

A small HTTP server around faster-whisper (OpenAI Whisper re-implemented on CTranslate2, MIT
licence). It runs next to the app, on the same machine or a private network, and is reached
through STT_URL. Learners' recordings are transcribed in memory and never written to disk.

  POST /v1/transcribe?language=de   body: the audio file (webm/ogg/mp4/wav, max 15 MB)
  -> {"text", "language", "duration", "detectedLanguage", "detectedProbability",
      "words": [{"w", "start", "end", "p"}], "engine"}
  GET  /health

Whisper is told which language to expect (so it does not translate), and a separate language
identification pass reports what the learner actually spoke. No text prompt is ever given: a
prompt would bias the recogniser toward the expected words and hide pronunciation problems.
Tokens containing digits are suppressed, so numbers come out in words ("twenty-five", not "25"):
a reading is then compared word for word with its text, and the grammar of spoken numbers (the
case endings of Russian and German numerals) stays visible in the transcript.

Environment: STT_MODEL (default "small"), STT_HOST (127.0.0.1), STT_PORT (8082),
STT_TOKEN (optional shared secret, sent by the app as "Authorization: Bearer ...").
"""

import io
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio

LANGS = {"en", "es", "de", "ru"}
MAX_BYTES = 15 * 1024 * 1024
MODEL_NAME = os.environ.get("STT_MODEL", "small")
TOKEN = os.environ.get("STT_TOKEN", "")

model = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8")
lock = threading.Lock()


def numeral_tokens() -> list[int]:
    """Ids of the vocabulary tokens that contain a digit or a currency/percent sign."""
    tok = model.hf_tokenizer
    ids = []
    for i in range(tok.get_vocab_size()):
        text = tok.decode([i])
        if any(c.isdigit() for c in text) or any(c in "%$€£₽°" for c in text):
            ids.append(i)
    return ids


SUPPRESS = [-1, *numeral_tokens()]


def transcribe(audio_bytes: bytes, language: str) -> dict:
    audio = decode_audio(io.BytesIO(audio_bytes), sampling_rate=16000)
    duration = len(audio) / 16000
    with lock:
        detected, detected_p, _ = model.detect_language(audio)
        segments, _info = model.transcribe(
            audio,
            language=language,
            beam_size=5,
            word_timestamps=True,
            condition_on_previous_text=False,
            vad_filter=True,
            suppress_tokens=SUPPRESS,
        )
        words = []
        texts = []
        for seg in segments:
            texts.append(seg.text.strip())
            for w in seg.words or []:
                words.append({"w": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2), "p": round(w.probability, 3)})
    return {
        "text": " ".join(t for t in texts if t),
        "language": language,
        "duration": round(duration, 2),
        "detectedLanguage": detected,
        "detectedProbability": round(detected_p, 3),
        "words": words,
        "engine": f"faster-whisper {MODEL_NAME}",
    }


class Handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: dict) -> None:
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _authorised(self) -> bool:
        return not TOKEN or self.headers.get("authorization", "") == f"Bearer {TOKEN}"

    def do_GET(self) -> None:  # noqa: N802
        if urlparse(self.path).path == "/health":
            self._send(200, {"ok": True, "engine": f"faster-whisper {MODEL_NAME}"})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        url = urlparse(self.path)
        if url.path != "/v1/transcribe":
            return self._send(404, {"error": "not found"})
        if not self._authorised():
            return self._send(401, {"error": "unauthorised"})
        language = (parse_qs(url.query).get("language") or [""])[0]
        if language not in LANGS:
            return self._send(400, {"error": "unsupported language"})
        length = int(self.headers.get("content-length") or 0)
        if length <= 0 or length > MAX_BYTES:
            return self._send(413 if length > MAX_BYTES else 400, {"error": "audio missing or too large"})
        body = self.rfile.read(length)
        try:
            result = transcribe(body, language)
        except Exception as exc:  # undecodable audio and similar
            return self._send(422, {"error": f"cannot process audio: {type(exc).__name__}"})
        self._send(200, result)

    def log_message(self, fmt: str, *args) -> None:  # keep learners' requests out of the logs
        return


if __name__ == "__main__":
    host = os.environ.get("STT_HOST", "127.0.0.1")
    port = int(os.environ.get("STT_PORT", "8082"))
    print(f"STT service ({MODEL_NAME}) listening on http://{host}:{port}", file=sys.stderr, flush=True)
    ThreadingHTTPServer((host, port), Handler).serve_forever()
