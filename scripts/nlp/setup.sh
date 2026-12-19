#!/usr/bin/env bash
# One-time setup of the NLP toolchain used by `npm run nlp:analyze` (content authors only;
# the app itself never runs Python). Creates .venv-nlp with spaCy, the four language models,
# wordfreq, and extracts the Wiktionary data (about 3 GB downloaded, ~40 MB kept) into .cache/wiktionary.
set -euo pipefail
cd "$(dirname "$0")/../.."
WIKTIONARY_URL="https://huggingface.co/datasets/DataDock/wiktextract/resolve/main/2026-10-01.jsonl.gz"

python3 -m venv .venv-nlp
.venv-nlp/bin/pip install -q spacy==3.8.7 click wordfreq==3.1.1
for m in en_core_web_md-3.8.0 es_core_news_md-3.8.0 de_core_news_md-3.8.0 ru_core_news_md-3.8.0; do
  .venv-nlp/bin/pip install -q "https://github.com/explosion/spacy-models/releases/download/$m/$m-py3-none-any.whl"
done
.venv-nlp/bin/pip install -q pymorphy3 pymorphy3-dicts-ru  # used by the Russian spaCy lemmatizer

mkdir -p .cache/wiktionary .cache/nlp
if [ ! -f .cache/wiktionary/ru.jsonl.gz ]; then
  curl -sL "$WIKTIONARY_URL" | gunzip | .venv-nlp/bin/python scripts/nlp/extract_wiktionary.py .cache/wiktionary
fi
echo "NLP toolchain ready. Run: npm run nlp:analyze"
