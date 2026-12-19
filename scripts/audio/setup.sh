#!/usr/bin/env bash
# One-time setup of the audio toolchain used by `npm run audio:generate` (content authors only;
# the app never synthesises audio). Creates .venv-tts with Piper (neural TTS, offline) and
# faster-whisper (speech recogniser used to check every generated file), and downloads the voices
# listed in src/content/voices.ts from https://huggingface.co/rhasspy/piper-voices (~65 MB each).
# Needs python3 and ffmpeg (with libmp3lame).
set -euo pipefail
cd "$(dirname "$0")/../.."

command -v ffmpeg >/dev/null || { echo "ffmpeg is required (apt-get install ffmpeg)"; exit 1; }
python3 -m venv .venv-tts
.venv-tts/bin/python -m pip install -q piper-tts==1.9.2 faster-whisper==1.2.1 "av>=14,<16" numpy num2words==0.5.14

BASE="https://huggingface.co/rhasspy/piper-voices/resolve/main"
mkdir -p .cache/piper/voices
for model in $(npx tsx -e 'import { VOICES } from "./src/content/voices"; console.log([...new Set(Object.values(VOICES).map((v) => v.model))].join(" "))'); do
  read -r lang region name quality <<<"$(echo "$model" | sed -E 's/^([a-z]+)_([A-Z]+)-(.+)-([a-z_]+)$/\1 \2 \3 \4/')"
  dir=".cache/piper/voices/$model"
  mkdir -p "$dir"
  path="$lang/${lang}_$region/$name/$quality"
  for f in "$model.onnx" "$model.onnx.json" MODEL_CARD; do
    [ -s "$dir/$f" ] || curl -sSfL -o "$dir/$f" "$BASE/$path/$f"
  done
  echo "voice $model ready"
done
# Speech recogniser used by the intelligibility check (downloaded once, then used offline).
HF_HOME=.cache/hf .venv-tts/bin/python -I -c 'from faster_whisper import WhisperModel; WhisperModel("small", device="cpu", compute_type="int8")'
echo "Audio toolchain ready. Run: npm run audio:generate"
