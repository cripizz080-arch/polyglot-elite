/**
 * Automatic grammar and spelling check through LanguageTool (open source, LGPL), used by the
 * Writing Lab, the Speaking Studio (on transcripts) and the written part of exams.
 *
 * LanguageTool runs as a separate HTTP service (`npm run services:setup`, then
 * `npm run services:start`), reached through LANGUAGETOOL_URL. The public API
 * (https://api.languagetool.org) also works, with LANGUAGETOOL_USERNAME and LANGUAGETOOL_API_KEY
 * for the paid tier; learners' texts then leave the server, so the docs recommend the local one.
 *
 * It is a rule-based checker: what it reports is usually right, but it misses many errors
 * (wrong case after a preposition, tense choice, register, coherence...). The Writing Lab says so,
 * and adds the AI review when an AI provider is configured.
 */

export type WritingErrorCategory = "grammar" | "lexical" | "syntax" | "spelling" | "punctuation" | "register" | "coherence" | "style";

export const CATEGORY_LABELS: Record<WritingErrorCategory, string> = {
  grammar: "Grammatica",
  lexical: "Lessico",
  syntax: "Sintassi",
  spelling: "Ortografia",
  punctuation: "Punteggiatura",
  register: "Registro",
  coherence: "Coerenza",
  style: "Stile",
};

export interface GrammarIssue {
  /** Character offset and length in the checked text (UTF-16 code units, as in JavaScript strings). */
  offset: number;
  length: number;
  fragment: string;
  category: WritingErrorCategory;
  ruleId: string;
  /** LanguageTool's own message, written in the checked language. */
  message: string;
  replacements: string[];
  source: "languagetool";
}

const LT_LANGUAGE: Record<string, string> = { en: "en-GB", es: "es", de: "de-DE", ru: "ru-RU" };

interface LtMatch {
  offset: number;
  length: number;
  message: string;
  shortMessage?: string;
  replacements: { value: string }[];
  rule: { id: string; issueType?: string; category: { id: string; name?: string } };
}

const SPELLING_CATEGORIES = new Set(["TYPOS", "CASING", "COMPOUNDING", "EMPFOHLENE_RECHTSCHREIBUNG", "SPELLING"]);
const PUNCTUATION_CATEGORIES = new Set(["PUNCTUATION", "TYPOGRAPHY", "HILFESTELLUNG_KOMMASETZUNG", "KOMMA"]);
const LEXICAL_CATEGORIES = new Set(["CONFUSED_WORDS", "COLLOCATIONS", "SEMANTICS", "FALSE_FRIENDS", "MISUSED_TERMS_EU_PUBLICATIONS", "WORD_CHOICE"]);
const STYLE_CATEGORIES = new Set(["STYLE", "REDUNDANCY", "REPETITIONS", "REPETITIONS_STYLE", "PLAIN_ENGLISH", "WIKIPEDIA", "TEXT_ANALYSIS"]);
const REGISTER_CATEGORIES = new Set(["REGISTER", "COLLOQUIALISMS", "GENDER_NEUTRALITY"]);
/** Variant-preference rules: a correct British or American form is not a mistake for a learner. */
const IGNORED_CATEGORIES = new Set(["AMERICAN_ENGLISH", "BRITISH_ENGLISH", "AMERICAN_ENGLISH_STYLE", "BRITISH_ENGLISH_STYLE"]);
/**
 * Rules that flag choices which are not mistakes for a learner: Oxford "-ize" spelling (both forms
 * are standard British English) and the optional comma before "and" between short clauses.
 */
const IGNORED_RULES = /^(OXFORD_SPELLING|COMMA_COMPOUND_SENTENCE)/;
const SYNTAX_RULE = /WORD_?ORDER|WORTSTELLUNG|SATZSTELLUNG|VERB_?POS|POSICION|ORDEN|PORYADOK|SENTENCE_FRAGMENT|MISSING_VERB|INCOMPLETE/i;

/** Maps a LanguageTool rule to the Writing Lab's error categories (exported for tests). */
export function categorize(rule: LtMatch["rule"]): WritingErrorCategory | null {
  const cat = rule.category.id.toUpperCase();
  if (IGNORED_CATEGORIES.has(cat) || IGNORED_RULES.test(rule.id)) return null;
  if (rule.issueType === "misspelling" || SPELLING_CATEGORIES.has(cat)) return "spelling";
  if (PUNCTUATION_CATEGORIES.has(cat) || rule.issueType === "typographical" || rule.issueType === "whitespace") return "punctuation";
  if (rule.issueType === "register" || REGISTER_CATEGORIES.has(cat)) return "register";
  if (LEXICAL_CATEGORIES.has(cat)) return "lexical";
  if (SYNTAX_RULE.test(rule.id)) return "syntax";
  if (STYLE_CATEGORIES.has(cat) || rule.issueType === "style" || rule.issueType === "locale-violation") return "style";
  return "grammar";
}

export function grammarCheckerConfigured(): boolean {
  return Boolean(process.env.LANGUAGETOOL_URL) || override !== undefined;
}

type Checker = (text: string, languageCode: string) => Promise<GrammarIssue[]>;
let override: Checker | undefined;
/** Test hook: replace the checker (undefined restores the real one). */
export function setGrammarCheckerForTests(c: Checker | undefined) {
  override = c;
}

export class GrammarCheckError extends Error {}

/**
 * LanguageTool reads a single line break as a space, so a heading without a full stop ("Ergebnisse")
 * would run into the next sentence and make it look mid-sentence. Every single line break is sent
 * as a paragraph break, and the offsets of the matches are mapped back to the original text.
 */
function asParagraphs(text: string): { sent: string; toOriginal: (offset: number) => number } {
  const inserted: number[] = []; // positions in the sent text where an extra "\n" was added
  let sent = "";
  for (let i = 0; i < text.length; i++) {
    sent += text[i];
    if (text[i] === "\n" && text[i - 1] !== "\n" && text[i + 1] !== "\n") {
      inserted.push(sent.length);
      sent += "\n";
    }
  }
  return {
    sent,
    toOriginal: (offset) => {
      let shift = 0;
      for (const pos of inserted) if (pos < offset) shift++;
      return offset - shift;
    },
  };
}

async function ltCheck(original: string, language: string): Promise<LtMatch[]> {
  const { sent: text, toOriginal } = asParagraphs(original);
  const base = process.env.LANGUAGETOOL_URL!.replace(/\/$/, "");
  const form = new URLSearchParams({ language, text });
  if (process.env.LANGUAGETOOL_USERNAME && process.env.LANGUAGETOOL_API_KEY) {
    form.set("username", process.env.LANGUAGETOOL_USERNAME);
    form.set("apiKey", process.env.LANGUAGETOOL_API_KEY);
  }
  const res = await fetch(`${base}/v2/check`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw new GrammarCheckError("Il correttore automatico non è raggiungibile.");
  });
  if (!res.ok) throw new GrammarCheckError(`Il correttore automatico ha risposto con un errore (${res.status}).`);
  const body = (await res.json()) as { matches?: LtMatch[] };
  return (body.matches ?? []).map((m) => {
    const offset = toOriginal(m.offset);
    return { ...m, offset, length: toOriginal(m.offset + m.length) - offset };
  });
}

function toIssue(text: string, m: LtMatch, category: WritingErrorCategory): GrammarIssue {
  return {
    offset: m.offset,
    length: m.length,
    fragment: text.slice(m.offset, m.offset + m.length),
    category,
    ruleId: m.rule.id,
    message: m.message,
    replacements: m.replacements.slice(0, 4).map((r) => r.value),
    source: "languagetool",
  };
}

/**
 * Checks `text` and returns the issues in text order. `ignoreWords` (names given in the task, for
 * instance) are never reported as spelling mistakes. English is checked against both British and
 * American spelling: a word is a spelling mistake only if it is wrong in both.
 */
export async function checkGrammar(text: string, languageCode: string, ignoreWords: string[] = []): Promise<GrammarIssue[]> {
  if (override) return override(text, languageCode);
  if (!process.env.LANGUAGETOOL_URL) throw new GrammarCheckError("Il correttore automatico non è configurato su questo server.");
  const lang = LT_LANGUAGE[languageCode];
  if (!lang) throw new GrammarCheckError("Lingua non supportata dal correttore.");
  const [main, us] = await Promise.all([ltCheck(text, lang), languageCode === "en" ? ltCheck(text, "en-US") : Promise.resolve(null)]);
  const usSpelling = new Set((us ?? []).filter((m) => categorize(m.rule) === "spelling").map((m) => `${m.offset}:${m.length}`));
  const ignore = new Set(ignoreWords.map((w) => w.toLowerCase()));
  const issues: GrammarIssue[] = [];
  for (const m of main) {
    const category = categorize(m.rule);
    if (!category) continue;
    const fragment = text.slice(m.offset, m.offset + m.length);
    if (category === "spelling" && ignore.has(fragment.toLowerCase())) continue;
    if (category === "spelling" && us && !usSpelling.has(`${m.offset}:${m.length}`)) continue;
    issues.push(toIssue(text, m, category));
  }
  return issues.sort((a, b) => a.offset - b.offset);
}
