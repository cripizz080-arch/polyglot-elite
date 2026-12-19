"""
Stream the English-Wiktionary extract by wiktextract (kaikki.org, CC BY-SA 4.0) from stdin
and keep a compact record for every English, Spanish, German and Russian entry.

    curl -sL <jsonl.gz url> | gunzip | python scripts/nlp/extract_wiktionary.py .cache/wiktionary

Output: <out>/<lang>.jsonl.gz, one entry per line:
  {"w": word, "p": pos, "s": [{"g": gloss, "t": tags, "f": [form_of lemmas]}],
   "ipa": [...], "fm": [[form, tags], ...], "it": [[sense, [italian...]], ...], "syn": [...], "ant": [...]}
"""
import gzip, json, sys, os

LANGS = {"en", "es", "de", "ru"}
out_dir = sys.argv[1]
os.makedirs(out_dir, exist_ok=True)
outs = {l: gzip.open(os.path.join(out_dir, f"{l}.jsonl.gz.tmp"), "wt", encoding="utf-8") for l in LANGS}
counts = {l: 0 for l in LANGS}
seen = 0

for line in sys.stdin:
    seen += 1
    # cheap pre-filter before parsing JSON
    if '"lang_code": "' not in line:
        continue
    try:
        e = json.loads(line)
    except Exception:
        continue
    lang = e.get("lang_code")
    if lang not in LANGS or "word" not in e or "pos" not in e:
        continue
    senses = []
    for s in e.get("senses", [])[:12]:
        g = (s.get("glosses") or [None])[-1] if s.get("glosses") else None
        fo = [f.get("word") for f in (s.get("form_of") or []) + (s.get("alt_of") or []) if f.get("word")]
        if not g and not fo:
            continue
        tags = [t for t in s.get("tags", []) if t not in ("form-of", "alt-of")]
        rec = {"g": g}
        if tags: rec["t"] = tags[:10]
        if fo: rec["f"] = fo[:3]
        senses.append(rec)
    if not senses:
        continue
    r = {"w": e["word"], "p": e["pos"], "s": senses}
    ipa = []
    for snd in e.get("sounds", []):
        if "ipa" in snd and snd["ipa"] not in ipa:
            ipa.append(snd["ipa"])
        if len(ipa) >= 3: break
    if ipa: r["ipa"] = ipa
    forms = [[f["form"], f.get("tags", [])] for f in e.get("forms", [])
             if f.get("form") and "table-tags" not in f.get("tags", []) and "inflection-template" not in f.get("tags", [])]
    if forms: r["fm"] = forms[:80]
    if lang == "en":
        it = {}
        for t in e.get("translations", []):
            if t.get("code") == "it" and t.get("word"):
                it.setdefault(t.get("sense") or "", []).append(t["word"])
        if it: r["it"] = [[k, v[:6]] for k, v in list(it.items())[:8]]
    syn = [x["word"] for x in e.get("synonyms", [])[:8] if x.get("word")]
    ant = [x["word"] for x in e.get("antonyms", [])[:6] if x.get("word")]
    if syn: r["syn"] = syn
    if ant: r["ant"] = ant
    outs[lang].write(json.dumps(r, ensure_ascii=False) + "\n")
    counts[lang] += 1
    if seen % 500000 == 0:
        print(seen, counts, flush=True)

for l, f in outs.items():
    f.close()
    os.replace(os.path.join(out_dir, f"{l}.jsonl.gz.tmp"), os.path.join(out_dir, f"{l}.jsonl.gz"))
print("done", seen, counts, flush=True)
