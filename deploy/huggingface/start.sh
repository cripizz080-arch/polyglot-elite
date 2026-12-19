#!/usr/bin/env bash
# Starts POLYGLOT ELITE in a Hugging Face Space: database (restored from the backup dataset),
# migrations and content, LanguageTool, speech recogniser, the app on port 7860, and a backup
# every BACKUP_EVERY seconds and on shutdown.
set -euo pipefail
cd /home/ubuntu/app
export PATH="/usr/lib/postgresql/16/bin:$PATH"
export DATABASE_URL="postgres://postgres@127.0.0.1:5432/polyglot"
export LANGUAGETOOL_URL="http://127.0.0.1:8081" STT_URL="http://127.0.0.1:8082"
export APP_URL="${APP_URL:-https://${SPACE_HOST:-localhost:7860}}"
PY=/home/ubuntu/app/.venv-stt/bin/python
PGDATA=/home/ubuntu/pgdata

if [ ! -s "$PGDATA/PG_VERSION" ]; then initdb -D "$PGDATA" -U postgres --auth=trust -E UTF8 >/dev/null; fi
pg_ctl -D "$PGDATA" -o "-c listen_addresses=127.0.0.1 -c unix_socket_directories=/tmp" -l /home/ubuntu/postgres.log -w start
if ! psql -h 127.0.0.1 -U postgres -Atc "select 1 from pg_database where datname='polyglot'" | grep -q 1; then
  createdb -h 127.0.0.1 -U postgres polyglot
  "$PY" /home/ubuntu/backup.py restore
fi
npm run -s db:migrate
npm run -s db:seed

java -Xmx"${LANGUAGETOOL_HEAP:-1g}" -cp ".cache/languagetool/lib/*" org.languagetool.server.HTTPServer --port 8081 >/home/ubuntu/languagetool.log 2>&1 &
HF_HOME=.cache/hf HF_HUB_OFFLINE=1 STT_PORT=8082 "$PY" -I scripts/services/stt/server.py >/home/ubuntu/stt.log 2>&1 &

npx next start -H 0.0.0.0 -p 7860 &
APP=$!

( while sleep "${BACKUP_EVERY:-300}"; do "$PY" /home/ubuntu/backup.py backup || echo "backup: failed, will retry"; done ) &
LOOP=$!

shutdown() {
  echo "Shutting down: last backup"
  kill "$LOOP" "$APP" 2>/dev/null || true
  "$PY" /home/ubuntu/backup.py backup || echo "backup: final backup failed"
  pg_ctl -D "$PGDATA" -m fast stop || true
  exit 0
}
trap shutdown TERM INT
wait "$APP"
