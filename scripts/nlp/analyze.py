"""
Morphological analysis of the Reading Studio texts.

    .venv-nlp/bin/python scripts/nlp/analyze.py .cache/nlp/texts.json .cache/wiktionary src/content/languages

For every word of every text it records lemma, part of speech and morphological features
(spaCy, a model per language), checks the lemma against the inflected forms listed in
Wiktionary and corrects it when the two disagree, joins German separable verbs and English
phrasal verbs, and attaches word frequency (wordfreq). Tokens whose analysis is not
reliable are flagged (c = 0) so the reader can say so.

It also writes a lexicon with the Wiktionary data (IPA, glosses, Italian translations for
English words, stressed forms for Russian, synonyms) for every lemma that occurs in the texts.

Outputs, per language:
  <lang>/reading-analysis.json   {"generator": ..., "texts": {id: {"hash", "title", "paragraphs", "stats"}}}
  <lang>/lexicon.json            {"generator": ..., "entries": {lemma: {...}}}

Sources and licences: spaCy models (MIT; Spanish model GPL-3.0, used only offline to produce
annotations, not shipped), Wiktionary via wiktextract/kaikki.org (CC BY-SA 4.0, attribution in
the app), wordfreq (Apache 2.0 code, CC BY-SA 4.0 data).
"""
import gzip
import json
import os
import re
import sys
from collections import defaultdict

import spacy
import wordfreq

MODELS = {"en": "en_core_web_md", "es": "es_core_news_md", "de": "de_core_news_md", "ru": "ru_core_news_md"}
WIKTIONARY_DUMP = "2026-10-01"

# Universal POS -> Wiktionary parts of speech that can host the same lemma.
UPOS_TO_WIKT = {
    # predicative adjectives are tagged ADV in German; contractions (del, al, zum) are ADP
    "NOUN": {"noun", "num"}, "PROPN": {"name", "noun"}, "VERB": {"verb"}, "AUX": {"verb"},
    "ADJ": {"adj", "verb"}, "ADV": {"adv", "particle", "adj"}, "ADP": {"prep", "postp", "prep_phrase", "contraction", "conj", "adv"},
    "CCONJ": {"conj"}, "SCONJ": {"conj", "adv", "pron"}, "PRON": {"pron", "det"},
    "DET": {"det", "article", "pron", "adj"}, "NUM": {"num", "adj"}, "INTJ": {"intj"},
    "PART": {"particle", "adv", "conj"},
}
CONTENT_POS = {"NOUN", "VERB", "ADJ", "ADV"}
HAS_LETTER = re.compile(r"[^\W\d_]", re.UNICODE)
STRESS = "\u0301"


# Wiktionary "form of" links that are not inflections: spelling variants, archaisms, errors.
NOISE_TAGS = {
    "alternative", "archaic", "obsolete", "misspelling", "nonstandard", "abbreviation", "clipping",
    "dialectal", "eye-dialect", "pronunciation-spelling", "reflexive-of", "rare", "Internet",
    "uncommon", "honorific", "euphemistic", "slang", "initialism", "acronym", "contraction",
}
PARADIGM_POS = {"pron", "det", "article"}  # their tables list other persons, not inflections
# Tags that mark a "form of" sense as an inflection (plural of, genitive of, 3rd person of…).
# Other "form of" senses are derivations (diminutive of, female equivalent of, passive of):
# those are words in their own right.
INFLECTION_TAGS = {
    "singular", "plural", "first-person", "second-person", "third-person", "nominative", "accusative",
    "dative", "genitive", "instrumental", "prepositional", "locative", "vocative", "present", "past",
    "preterite", "imperfect", "future", "conditional", "subjunctive", "imperative", "infinitive",
    "participle", "gerund", "comparative", "superlative", "indicative", "perfect", "pluperfect",
}


def is_inflection(sense):
    return bool(INFLECTION_TAGS.intersection(sense.get("t", []))) or (sense.get("g") or "").lower().startswith("inflection of")


def plain(word):
    return word.replace(STRESS, "")


def load_wiktionary(path):
    """lemma entries: word -> [entry]; form index: form(lower) -> [(lemma, pos, tags)]."""
    entries = defaultdict(list)
    form_of = defaultdict(list)
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            e = json.loads(line)
            w, pos = e["w"], e["p"]
            lemma_senses = [s for s in e["s"] if "f" not in s or not is_inflection(s)]
            if not lemma_senses and all(NOISE_TAGS.intersection(s.get("t", [])) for s in e["s"]):
                lemma_senses = e["s"]  # a clipping or variant is still a word (exam, WG)
            for s in e["s"]:
                if NOISE_TAGS.intersection(s.get("t", [])) or not is_inflection(s):
                    continue
                for lem in s.get("f", []):
                    if len(lem) <= 40 and lem.count(" ") <= 3:
                        form_of[w.lower()].append((plain(lem), pos, s.get("t", [])))
            if lemma_senses:
                e["s"] = lemma_senses
                entries[w].append(e)
                if pos in PARADIGM_POS:
                    continue
                for form, tags in e.get("fm", []):
                    pf = plain(form).lower()
                    if pf and pf != w.lower() and "romanization" not in tags and not NOISE_TAGS.intersection(tags):
                        form_of[pf].append((w, pos, tags))
    return entries, form_of


def lookup(entries, word):
    """Entries for a lemma, tolerating case differences (German nouns, sentence-initial words)."""
    for cand in (word, word.lower(), word[:1].upper() + word[1:]):
        if cand in entries:
            return cand, entries[cand]
    return None, []


def compatible(upos, wpos):
    return wpos in UPOS_TO_WIKT.get(upos, set())


def variants(word):
    return dict.fromkeys((word, word.lower(), word[:1].upper() + word[1:]))


def known_lemma(entries, lemma, upos):
    for cand in variants(lemma):
        if any(compatible(upos, e["p"]) for e in entries.get(cand, [])):
            return cand
    return None


def german_compound(entries, word):
    """Splits an unknown German noun into a known first part and a known head noun."""
    for i in range(3, len(word) - 3):
        head = word[i:]
        head_key = known_lemma(entries, head[:1].upper() + head[1:], "NOUN")
        if not head_key:
            continue
        first = word[:i]
        for f in (first, first[:-1] if first.endswith("s") else None, first[:-1] if first.endswith("n") else None):
            if f and len(f) >= 3 and lookup(entries, f)[1]:
                return [lookup(entries, f)[0], head_key]
    return None


# UD feature -> Wiktionary inflection tag, to pick the reading of an ambiguous form that agrees
# with the context (German "funktioniert": 3rd person present or past participle).
UD_TO_WIKT = {
    ("VerbForm", "Part"): "participle", ("VerbForm", "Inf"): "infinitive", ("VerbForm", "Ger"): "gerund",
    ("Tense", "Past"): "past", ("Tense", "Pres"): "present", ("Tense", "Fut"): "future",
    ("Mood", "Ind"): "indicative", ("Mood", "Sub"): "subjunctive", ("Mood", "Imp"): "imperative", ("Mood", "Cnd"): "conditional",
    ("Person", "1"): "first-person", ("Person", "2"): "second-person", ("Person", "3"): "third-person",
    ("Number", "Sing"): "singular", ("Number", "Plur"): "plural",
    ("Case", "Nom"): "nominative", ("Case", "Acc"): "accusative", ("Case", "Dat"): "dative", ("Case", "Gen"): "genitive",
    ("Case", "Ins"): "instrumental", ("Case", "Loc"): "prepositional",
    ("Gender", "Masc"): "masculine", ("Gender", "Fem"): "feminine", ("Gender", "Neut"): "neuter",
    ("Aspect", "Perf"): "perfective", ("Aspect", "Imp"): "imperfective", ("Degree", "Cmp"): "comparative", ("Degree", "Sup"): "superlative",
}


def best_tags(tok, lemma, pool):
    """Among the tag sets Wiktionary lists for this form and lemma, the one closest to spaCy's features."""
    expected = {UD_TO_WIKT[(k, v)] for k, vs in tok.morph.to_dict().items() for v in vs.split(",") if (k, v) in UD_TO_WIKT}
    options = [t for l, _, t in pool if l.lower() == lemma.lower() and t]
    if not options:
        return None
    return max(options, key=lambda t: (len(expected & set(t)), -len(set(t) - expected)))


def resolve_lemma(tok, entries, form_of):
    """
    Returns (lemma, confidence, wiktionary_tags, alternatives).

    spaCy's contextual lemma is kept whenever Wiktionary knows it as a word of that part of
    speech. Only when spaCy produces a lemma that does not exist (a frequent failure of rule-based
    lemmatizers on irregular forms) do the inflection tables of Wiktionary decide; if they offer
    several lemmas, or none, the token is flagged as uncertain.
    """
    upos = tok.pos_
    if upos == "PROPN" and tok.text[:1].isupper():
        lem = tok.lemma_ or tok.text
        return (lem[:1].upper() + lem[1:]), 1, None, None
    spacy_lemma = plain(tok.lemma_ if tok.lang_ == "de" else tok.lemma_.lower())
    form = plain(tok.text).lower()
    # A single token is never the inflected form of a multi-word entry ("садись, пожалуйста"), and
    # a lone letter is not a form of anything (Wiktionary lists "С" under "азбука Брайля").
    raw = [] if len(form) == 1 else [c for c in form_of.get(form, []) if " " not in c[0]]
    cands = [(lem, pos, tags) for lem, pos, tags in raw if compatible(upos, pos)]

    known = known_lemma(entries, spacy_lemma, upos)
    if known:
        return known, 1, best_tags(tok, known, cands), None

    pool = cands or raw  # spaCy may also have the part of speech wrong
    lemmas = []
    for lem, _, _ in pool:
        if lem not in lemmas:
            lemmas.append(lem)
    if lemmas:
        # Several lemmas: prefer the much more frequent one (большая -> большой, not больший).
        lang = tok.lang_
        lemmas.sort(key=lambda l: -wordfreq.zipf_frequency(l, lang))
        zs = [wordfreq.zipf_frequency(l, lang) for l in lemmas[:2]]
        clear_winner = len(lemmas) == 1 or zs[0] - zs[1] >= 1.0
        tags = best_tags(tok, lemmas[0], pool)
        sure = clear_winner and bool(cands)
        return lemmas[0], 1 if sure else 0, tags, (lemmas[1:4] or None)
    own = known_lemma(entries, tok.text, upos)
    if own:
        return own, 1, None, None
    if spacy_lemma.lower() == form:
        # Same lemma as the form, only the part of speech is classified differently (del, нет, o'clock).
        for cand in variants(tok.text):
            if entries.get(cand):
                return cand, 1, None, None
    return spacy_lemma, 0, None, None


def multiword(tok, lang, entries):
    """German separable verbs (auf + stehen) and English phrasal verbs (give up)."""
    if lang == "de" and tok.pos_ in ("VERB", "AUX"):
        for child in tok.children:
            if child.dep_ == "svp":
                cand = child.text.lower() + tok.lemma_.lower()
                if lookup(entries, cand)[1]:
                    return cand, child.i
    if lang == "en" and tok.pos_ == "VERB":
        for child in tok.children:
            if child.dep_ == "prt":
                cand = f"{tok.lemma_.lower()} {child.text.lower()}"
                if lookup(entries, cand)[1]:
                    return cand, child.i
    return None, None


def analyze_doc(doc, lang, entries, form_of):
    tokens = []
    particle_owner = {}
    verb_mw = {}
    for tok in doc:
        mw, part_i = multiword(tok, lang, entries)
        if mw:
            particle_owner[part_i] = mw
            verb_mw[tok.i] = mw
    for tok in doc:
        if not HAS_LETTER.search(tok.text):
            continue
        lemma, conf, wtags, alt = resolve_lemma(tok, entries, form_of)
        compound = None
        if lang == "de" and tok.pos_ == "NOUN" and not conf:
            if known_lemma(entries, tok.text.lower(), "VERB"):
                lemma, conf, wtags = tok.text, 1, ["nominalized-infinitive"]  # das Niedergleiten
            else:
                compound = german_compound(entries, tok.text)
                if compound:
                    lemma, conf = tok.text if not tok.lemma_ else tok.lemma_, 1
        t = {"s": tok.idx, "e": tok.idx + len(tok.text), "l": lemma, "p": tok.pos_}
        if compound:
            t["cp"] = compound
        morph = str(tok.morph)
        if morph:
            t["m"] = morph
        if wtags:
            t["wt"] = wtags[:8]
        if tok.pos_ != "PROPN" and lemma.lower() != plain(tok.lemma_).lower():
            t["src"] = "wiktionary"
        if not conf:
            t["c"] = 0
        if alt:
            t["alt"] = alt
        if tok.i in verb_mw:
            t["k"] = verb_mw[tok.i]
        elif tok.i in particle_owner:
            t["k"] = particle_owner[tok.i]
            t["kp"] = 1  # this token is the particle of a separable / phrasal verb
        z = wordfreq.zipf_frequency(t.get("k") or lemma, lang)
        if z:
            t["z"] = round(z, 2)
        tokens.append(t)
    return tokens


HYPHENATED = re.compile(r"\w+(?:-\w+)+", re.UNICODE)


def merge_hyphenated(doc, entries):
    """Retokenizes hyphenated words that the dictionary lists as one word."""
    spans = []
    for m in HYPHENATED.finditer(doc.text):
        if lookup(entries, m.group(0))[1]:
            span = doc.char_span(m.start(), m.end(), alignment_mode="expand")
            if span is not None and len(span) > 1:
                spans.append(span)
    if spans:
        with doc.retokenize() as rt:
            for span in spacy.util.filter_spans(spans):
                rt.merge(span, attrs={"LEMMA": span.text.lower()})
    return doc


def sentence_of(doc, start):
    for sent in doc.sents:
        if sent.start_char <= start < sent.end_char:
            return sent.text.strip()
    return None


def load_corrections(path):
    """
    Hand-reviewed corrections for tokens the automatic analysis gets wrong (archaic enclitics,
    rare homographs in literary texts). Keyed by (reading id, lowercase surface form): every
    occurrence of that form in that reading takes the reviewed lemma, part of speech and tags.
    """
    if not os.path.exists(path):
        return {}
    data = json.load(open(path, encoding="utf-8"))
    return {(c["reading"], c["form"].lower()): c for c in data.get("corrections", [])}


def apply_corrections(tokens, segment, reading_id, corrections, lang, applied):
    for t in tokens:
        c = corrections.get((reading_id, segment[t["s"]:t["e"]].lower()))
        if not c:
            continue
        applied.add((reading_id, c["form"].lower()))
        t["l"], t["p"], t["src"] = c["lemma"], c["pos"], "review"
        for k in ("c", "alt", "m", "wt", "cp"):
            t.pop(k, None)
        if c.get("tags"):
            t["wt"] = c["tags"]
        z = wordfreq.zipf_frequency(c["lemma"], lang)
        if z:
            t["z"] = round(z, 2)
        else:
            t.pop("z", None)


def main():
    texts_path, wikt_dir, out_root = sys.argv[1:4]
    only = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None
    data = json.load(open(texts_path, encoding="utf-8"))
    for block in data:
        lang = block["lang"]
        if only and lang not in only:
            continue
        print(f"[{lang}] loading model and Wiktionary…", flush=True)
        nlp = spacy.load(MODELS[lang])
        entries, form_of = load_wiktionary(os.path.join(wikt_dir, f"{lang}.jsonl.gz"))
        corrections = load_corrections(os.path.join(out_root, lang, "analysis-corrections.json"))
        applied = set()
        texts = {}
        examples = defaultdict(list)
        used = defaultdict(set)  # lemma -> UPOS seen
        low = total = 0
        for r in block["readings"]:
            segs = [r["title"], *r["paragraphs"]]
            docs = [merge_hyphenated(d, entries) for d in nlp.pipe(segs)]
            analyzed = [analyze_doc(d, lang, entries, form_of) for d in docs]
            for seg, toks in zip(segs, analyzed):
                apply_corrections(toks, seg, r["id"], corrections, lang, applied)
            content = [t for seg in analyzed[1:] for t in seg if t["p"] in CONTENT_POS and not t.get("kp")]
            zs = [t.get("z", 0) for t in content]
            stats = {
                "tokens": sum(len(s) for s in analyzed[1:]),
                "content": len(content),
                "zipfMean": round(sum(zs) / len(zs), 2) if zs else None,
                "rareShare": round(sum(1 for z in zs if z < 3.5) / len(zs), 3) if zs else 0,
                "lemmas": len({t.get("k") or t["l"] for t in content}),
            }
            texts[r["id"]] = {"hash": r["hash"], "title": analyzed[0], "paragraphs": analyzed[1:], "stats": stats}
            for pi, (doc, toks) in enumerate(zip(docs[1:], analyzed[1:])):
                for t in toks:
                    lem = t.get("k") or t["l"]
                    used[lem].add(t["p"])
                    total += 1
                    low += 1 if t.get("c") == 0 else 0
                    if t["p"] in CONTENT_POS and not t.get("kp"):
                        sent = sentence_of(doc, t["s"])
                        if sent and all(x[0] != r["id"] for x in examples[lem]) and len(examples[lem]) < 4:
                            examples[lem].append([r["id"], sent])
            for t in analyzed[0]:
                used[t.get("k") or t["l"]].add(t["p"])
            for seg in analyzed:
                for t in seg:
                    for part in t.get("cp", []):
                        used[part].add("NOUN")

        lexicon = {}
        for lem, uposes in sorted(used.items()):
            key, es = lookup(entries, lem)
            base_of = None
            if not es:
                cands = form_of.get(plain(lem).lower(), [])
                if cands:
                    key, es = lookup(entries, cands[0][0])
                    base_of = [key, cands[0][2]] if es else None
            if not es:
                continue
            blocks = [e for e in es if any(compatible(u, e["p"]) for u in uposes)] or es[:1]
            out = {"w": key, "pos": []}
            if base_of:
                out["of"] = base_of  # e.g. Freundin: form of Freund (feminine)
            ipa = next((i for e in blocks for i in e.get("ipa", [])), None)
            if ipa:
                out["ipa"] = ipa
            for e in blocks[:3]:
                b = {"p": e["p"], "g": [s["g"] for s in e["s"] if s.get("g")][:5]}
                tags = sorted({t for s in e["s"][:1] for t in s.get("t", [])})
                if tags:
                    b["t"] = tags[:6]
                canon = next((f for f, t in e.get("fm", []) if "canonical" in t), None)
                if canon and canon != key:
                    b["canon"] = canon
                fm = [[f, t] for f, t in e.get("fm", []) if "canonical" not in t and "romanization" not in t][:24]
                if fm:
                    b["fm"] = fm
                if e.get("it"):
                    b["it"] = e["it"][:5]
                if e.get("syn"):
                    b["syn"] = e["syn"][:6]
                if e.get("ant"):
                    b["ant"] = e["ant"][:4]
                out["pos"].append(b)
            if examples.get(lem):
                out["ex"] = examples[lem]
            lexicon[lem] = out

        gen = {"spacy": spacy.__version__, "model": f"{MODELS[lang]}-{nlp.meta['version']}", "wiktionary": WIKTIONARY_DUMP, "wordfreq": wordfreq.__version__ if hasattr(wordfreq, "__version__") else "3"}
        os.makedirs(os.path.join(out_root, lang), exist_ok=True)
        with open(os.path.join(out_root, lang, "reading-analysis.json"), "w", encoding="utf-8") as f:
            json.dump({"generator": gen, "texts": texts}, f, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(out_root, lang, "lexicon.json"), "w", encoding="utf-8") as f:
            json.dump({"generator": gen, "source": "Wiktionary (wiktextract), CC BY-SA 4.0", "entries": lexicon}, f, ensure_ascii=False, separators=(",", ":"))
        unused = sorted(set(corrections) - applied)
        if unused:
            sys.exit(f"[{lang}] corrections that match no token: {unused}")
        covered = sum(1 for l in used if l in lexicon)
        print(f"[{lang}] {len(texts)} texts, {total} tokens, {low} flagged as uncertain ({low / max(total, 1):.1%}), lexicon {covered}/{len(used)} lemmas", flush=True)


if __name__ == "__main__":
    main()
