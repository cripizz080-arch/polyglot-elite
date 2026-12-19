#!/usr/bin/env bash
# One-time setup of the two local language services used by the Writing Lab, the Speaking Studio
# and the Examination Center (see docs/OPERATIONS.md):
#   - LanguageTool 6.8 (grammar and spelling checker, LGPL), from Maven Central -> .cache/languagetool
#   - faster-whisper (speech recogniser, MIT) with the Whisper "small" model -> .venv-stt, .cache/hf
# Needs Java 17+ with Maven, and python3. Nothing here is committed to the repository.
set -euo pipefail
cd "$(dirname "$0")/../.."

command -v java >/dev/null || { echo "Java 17+ is required for LanguageTool"; exit 1; }
command -v mvn >/dev/null || { echo "Maven is required to fetch LanguageTool from Maven Central"; exit 1; }
mvn -q -f scripts/services/languagetool/pom.xml dependency:copy-dependencies -DoutputDirectory="$PWD/.cache/languagetool/lib"
echo "LanguageTool ready ($(ls .cache/languagetool/lib | wc -l) jars)"

python3 -m venv .venv-stt
.venv-stt/bin/python -m pip install -q faster-whisper==1.2.1 "av>=14,<16"
HF_HOME=.cache/hf .venv-stt/bin/python -I -c 'from faster_whisper import WhisperModel; WhisperModel("small", device="cpu", compute_type="int8")'
echo "Speech recogniser ready."
echo "Start both with: npm run services:start (then set LANGUAGETOOL_URL and STT_URL in .env.local)"
