/**
 * Morphological analysis of reading texts: data types and Italian descriptions.
 *
 * The analysis itself is computed offline (scripts/nlp/analyze.py: spaCy models per language,
 * lemmas checked against Wiktionary's inflection tables) and published with the course.
 * This module only turns it into readable Italian, so it is safe to use on the client.
 */

/** One word of a text. Offsets are UTF-16 indices into the title or paragraph string. */
export interface AnalyzedToken {
  /** start / end offsets */
  s: number;
  e: number;
  /** lemma */
  l: string;
  /** Universal Dependencies part of speech (NOUN, VERB, …) */
  p: string;
  /** UD morphological features, e.g. "Case=Acc|Gender=Fem|Number=Sing" */
  m?: string;
  /** Wiktionary inflection tags for this form, when they were used to check or correct the lemma */
  wt?: string[];
  /** "wiktionary" when the lemma was corrected from Wiktionary's inflection tables; "review" when a reviewer fixed it by hand (analysis-corrections.json) */
  src?: string;
  /** 0 when the analysis is uncertain (several possible lemmas, or lemma unknown to the dictionary) */
  c?: 0;
  /** other possible lemmas */
  alt?: string[];
  /** lemma of the multi-word verb this token belongs to: German separable verb or English phrasal verb */
  k?: string;
  /** 1 when this token is the particle of that verb (e.g. "auf" in "steht … auf") */
  kp?: 1;
  /** Zipf frequency of the lemma (wordfreq; 7 = extremely common, below 3.5 = rare) */
  z?: number;
  /** parts of a German compound noun, e.g. ["Stadt", "Planer"] */
  cp?: string[];
}

export interface TextAnalysis {
  hash: string;
  title: AnalyzedToken[];
  paragraphs: AnalyzedToken[][];
  stats: { tokens: number; content: number; zipfMean: number | null; rareShare: number; lemmas: number };
}

export type ReadingAnalysis = Pick<TextAnalysis, "title" | "paragraphs">;

export interface ReadingProfile {
  minutes: number;
  /** Mean Zipf frequency of content words (nouns, verbs, adjectives, adverbs). */
  zipfMean: number | null;
  /** Share of content words outside the most frequent ~15 000 of the language (Zipf < 3.5). */
  rareShare: number;
  /** Distinct content lemmas. */
  lemmas: number;
  lexicalDifficulty: "bassa" | "media" | "alta" | "molto alta";
}

/** Dictionary data for a lemma (from Wiktionary). Glosses are in English. */
export interface LexiconData {
  /** headword as written in Wiktionary */
  w: string;
  ipa?: string;
  pos: {
    p: string;
    /** English glosses */
    g: string[];
    /** grammatical tags of the headword (gender, aspect, …) */
    t?: string[];
    /** stressed or canonical spelling (Russian stress marks, German noun with article) */
    canon?: string;
    /** inflected forms with their tags */
    fm?: [string, string[]][];
    /** Italian translations grouped by English sense (English words only) */
    it?: [string, string[]][];
    syn?: string[];
    ant?: string[];
  }[];
  /** sentences from other texts of the library containing the lemma: [readingId, sentence] */
  ex?: [string, string][];
  /** when the headword is itself a form of another word (participle, feminine of …): [base, tags] */
  of?: [string, string[]];
}

export const POS_IT: Record<string, string> = {
  NOUN: "sostantivo",
  PROPN: "nome proprio",
  VERB: "verbo",
  AUX: "verbo ausiliare",
  ADJ: "aggettivo",
  ADV: "avverbio",
  ADP: "preposizione",
  CCONJ: "congiunzione",
  SCONJ: "congiunzione subordinante",
  PRON: "pronome",
  DET: "determinante",
  NUM: "numerale",
  INTJ: "interiezione",
  PART: "particella",
  X: "altro",
};

const WIKT_POS_IT: Record<string, string> = {
  noun: "sostantivo", verb: "verbo", adj: "aggettivo", adv: "avverbio", prep: "preposizione", postp: "posposizione",
  conj: "congiunzione", pron: "pronome", det: "determinante", article: "articolo", num: "numerale", intj: "interiezione",
  particle: "particella", name: "nome proprio", phrase: "espressione", prep_phrase: "locuzione preposizionale",
  proverb: "proverbio", contraction: "contrazione", prefix: "prefisso", suffix: "suffisso",
};
export const wiktPosLabel = (p: string) => WIKT_POS_IT[p] ?? p;

const CASE: Record<string, string> = { Nom: "nominativo", Acc: "accusativo", Dat: "dativo", Gen: "genitivo", Ins: "strumentale", Loc: "prepositivo", Voc: "vocativo", Par: "partitivo" };
const GENDER: Record<string, string> = { Masc: "maschile", Fem: "femminile", Neut: "neutro" };
const NUMBER: Record<string, string> = { Sing: "singolare", Plur: "plurale" };
const PERSON: Record<string, string> = { "1": "1ª persona", "2": "2ª persona", "3": "3ª persona", First: "1ª persona", Second: "2ª persona", Third: "3ª persona" };
const PRONTYPE: Record<string, string> = { Prs: "personale", Dem: "dimostrativo", Rel: "relativo", Int: "interrogativo", Art: "articolo", Ind: "indefinito", Tot: "totale", Neg: "negativo", Rcp: "reciproco", Emp: "enfatico" };

function feats(m?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const kv of (m ?? "").split("|")) {
    const [k, v] = kv.split("=");
    if (k && v) out[k] = v;
  }
  return out;
}

/** Tense and mood named the way a learner of that language meets them. */
function tenseMood(f: Record<string, string>, lang: string): string | null {
  const { Tense: t, Mood: mood, VerbForm: vf, Aspect: asp } = f;
  if (vf === "Inf") return "infinito";
  if (vf === "Conv") return t === "Past" ? "gerundio verbale (деепричастие) passato" : "gerundio verbale (деепричастие)";
  if (vf === "Ger") return lang === "en" ? "forma in -ing (gerund)" : "gerundio";
  if (vf === "Part") {
    if (lang === "en" && (asp === "Prog" || t === "Pres")) return "forma in -ing (participio presente)";
    if (lang === "ru") return t === "Pres" ? "participio presente" : "participio passato";
    return t === "Pres" ? "participio presente" : "participio passato";
  }
  if (mood === "Imp") return "imperativo";
  if (mood === "Cnd") return "condizionale";
  if (mood === "Sub") {
    if (lang === "de") return t === "Past" ? "Konjunktiv II" : "Konjunktiv I";
    if (lang === "es") return t === "Imp" || t === "Past" ? "imperfetto del congiuntivo" : "presente del congiuntivo";
    return "congiuntivo";
  }
  const tense: Record<string, string> =
    lang === "es"
      ? { Pres: "presente", Past: "pretérito indefinido", Imp: "imperfetto", Fut: "futuro", Pqp: "trapassato" }
      : lang === "de"
        ? { Pres: "presente", Past: "Präteritum", Fut: "futuro" }
        : lang === "en"
          ? { Pres: "presente", Past: "past simple" }
          : { Pres: "presente", Past: "passato", Fut: "futuro" };
  if (!t) return null;
  const name = tense[t] ?? t;
  return mood === "Ind" && lang !== "en" ? `${name} indicativo` : name;
}

/** Italian description of a token's form, e.g. "3ª persona singolare, presente indicativo". */
export function describeForm(t: AnalyzedToken, lang: string): string | null {
  if ((t.src === "wiktionary" || t.src === "review") && t.wt?.length) return describeWiktTags(t.wt);
  const f = feats(t.m);
  const parts: string[] = [];
  if (t.p === "VERB" || t.p === "AUX") {
    if (f.Aspect === "Perf" || f.Aspect === "Imp") parts.push(f.Aspect === "Perf" ? "aspetto perfettivo" : "aspetto imperfettivo");
    const tm = tenseMood(f, lang);
    const pn = [f.Person ? PERSON[f.Person] : null, f.Number ? NUMBER[f.Number] : null].filter(Boolean).join(" ");
    // The Russian past agrees in gender and number, not in person.
    if (lang === "ru" && f.Tense === "Past" && !f.Person && f.Gender) parts.push(`${GENDER[f.Gender]} ${NUMBER[f.Number ?? "Sing"] ?? ""}`.trim());
    else if (pn) parts.push(pn);
    if (tm) parts.push(tm);
    if (f.Voice === "Pass") parts.push("passivo");
    if (f.Voice === "Mid" && lang === "ru") parts.push("forma in -ся");
    if (f.Polarity === "Neg") parts.push("negativo");
  } else {
    if (f.PronType && (t.p === "PRON" || t.p === "DET")) parts.push(f.PronType === "Art" ? (f.Definite === "Ind" ? "articolo indeterminativo" : "articolo determinativo") : PRONTYPE[f.PronType] ?? f.PronType);
    if (f.Poss === "Yes" && f.PronType !== "Prs") parts.push("possessivo");
    if (f.Person && t.p === "PRON") parts.push(PERSON[f.Person]!);
    if (f.Case) parts.push(CASE[f.Case] ?? f.Case);
    if (f.Gender) parts.push(GENDER[f.Gender] ?? f.Gender);
    if (f.Number) parts.push(NUMBER[f.Number] ?? f.Number);
    if (f.Animacy && lang === "ru" && t.p === "NOUN") parts.push(f.Animacy === "Anim" ? "animato" : "inanimato");
    if (f.Degree === "Cmp") parts.push("comparativo");
    if (f.Degree === "Sup") parts.push("superlativo");
    if (f.Variant === "Short") parts.push("forma breve");
  }
  return parts.length ? parts.join(", ") : null;
}

const WIKT_TAG_IT: Record<string, string> = {
  "first-person": "1ª persona", "second-person": "2ª persona", "third-person": "3ª persona",
  singular: "singolare", plural: "plurale", present: "presente", past: "passato", preterite: "pretérito indefinido",
  imperfect: "imperfetto", future: "futuro", conditional: "condizionale", subjunctive: "congiuntivo",
  indicative: "indicativo", imperative: "imperativo", infinitive: "infinito", participle: "participio",
  gerund: "gerundio", masculine: "maschile", feminine: "femminile", neuter: "neutro", nominative: "nominativo",
  accusative: "accusativo", dative: "dativo", genitive: "genitivo", instrumental: "strumentale",
  prepositional: "prepositivo", locative: "locativo", perfective: "perfettivo", imperfective: "imperfettivo",
  comparative: "comparativo", superlative: "superlativo", formal: "formale", informal: "informale",
  pluperfect: "trapassato", perfect: "perfetto", "subjunctive-i": "Konjunktiv I", "subjunctive-ii": "Konjunktiv II",
  strong: "declinazione forte", weak: "declinazione debole", mixed: "declinazione mista", definite: "determinato",
  indefinite: "indeterminato", short: "forma breve", animate: "animato", inanimate: "inanimato", "with-voseo": "voseo",
  vos: "vos", usted: "usted", ustedes: "ustedes", affirmative: "affermativo", negative: "negativo", reflexive: "riflessivo",
  passive: "passivo", active: "attivo", "with-enclitic": "con pronome enclitico", "past-perfect": "trapassato", progressive: "progressivo", possessive: "possessivo",
};

export function describeWiktTags(tags: string[]): string {
  const known = tags.filter((t) => WIKT_TAG_IT[t]);
  return known.map((t) => WIKT_TAG_IT[t]).join(", ");
}

/** True for tokens that carry meaning worth a dictionary card (not numbers or symbols). */
export const isLexical = (t: AnalyzedToken) => t.p !== "PUNCT" && t.p !== "SYM" && t.p !== "NUM" && t.p !== "X";

/** The lemma to show and look up: the whole separable / phrasal verb when there is one. */
export const headLemma = (t: AnalyzedToken) => t.k ?? t.l;

export function frequencyLabel(z: number | undefined): string | null {
  if (z === undefined) return null;
  if (z >= 5.5) return "parola molto frequente";
  if (z >= 4.5) return "parola frequente";
  if (z >= 3.5) return "parola di uso medio";
  if (z >= 2.5) return "parola poco frequente";
  return "parola rara";
}

/** Finds the token covering a character offset. */
export function tokenAt(tokens: AnalyzedToken[] | undefined, offset: number): AnalyzedToken | null {
  if (!tokens) return null;
  for (const t of tokens) if (offset >= t.s && offset < t.e) return t;
  return null;
}

const ARTICLE = /^(the|a|an|to|el|la|los|las|lo|un|una|der|die|das|ein|eine)\s+/i;
/** Normalizes a dictionary term or lemma for matching: no article, no stress marks, lower case. */
export const lemmaKey = (term: string) => term.normalize("NFD").replace(/\u0301/g, "").normalize("NFC").toLocaleLowerCase().replace(ARTICLE, "").trim();

/** The sentence of `text` that contains the span [start, end). */
export function sentenceAround(text: string, start: number, end: number): string {
  const before = text.slice(0, start);
  const from = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "), before.lastIndexOf("\n")) + 1;
  const rest = text.slice(end);
  const m = rest.search(/[.!?…](\s|$)|\n/);
  const to = m === -1 ? text.length : end + m + 1;
  return text.slice(from, to).trim();
}
