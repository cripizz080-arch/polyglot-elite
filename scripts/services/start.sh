#!/usr/bin/env bash
# Starts the local language services in the foreground, both bound to 127.0.0.1:
#   LanguageTool on LANGUAGETOOL_PORT (8081)  ->  LANGUAGETOOL_URL=http://127.0.0.1:8081
#   speech recogniser on STT_PORT (8082)      ->  STT_URL=http://127.0.0.1:8082
# Stops both when either exits or on Ctrl-C.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -d .cache/languagetool/lib ] && [ -x .venv-stt/bin/python ] || { echo "Run npm run services:setup first"; exit 1; }

java -Xmx${LANGUAGETOOL_HEAP:-1g} -cp ".cache/languagetool/lib/*" org.languagetool.server.HTTPServer --port "${LANGUAGETOOL_PORT:-8081}" &
LT=$!
HF_HOME=.cache/hf HF_HUB_OFFLINE=1 STT_PORT="${STT_PORT:-8082}" .venv-stt/bin/python -I scripts/services/stt/server.py &
STT=$!
trap 'kill $LT $STT 2>/dev/null' EXIT INT TERM
wait -n $LT $STT
