/**
 * Writing Lab and speech analysis, pure functions: mapping LanguageTool rules to error
 * categories, merging automatic and AI issues, scoring, text metrics, fluency, clarity and
 * the read-aloud alignment.
 */
import { describe, expect, it } from "vitest";
import { categorize, type GrammarIssue } from "@/server/language/grammar";
import { errorDensity, measuredScores, mergeIssues, publicIssue } from "@/server/services/writing";
import { textMetrics } from "@/server/language/text-metrics";
import { alignReadAloud, clarityMetrics, fluencyMetrics } from "@/server/speech/metrics";
import type { TranscriptWord } from "@/server/speech/stt";

const rule = (id: string, category: string, issueType?: string) => ({ id, issueType, category: { id: category } });

describe("categorize", () => {
  it("maps LanguageTool categories to the Writing Lab's error types", () => {
    expect(categorize(rule("MORFOLOGIK_RULE_EN_GB", "TYPOS", "misspelling"))).toBe("spelling");
    expect(categorize(rule("COMMA_PARENTHESIS_WHITESPACE", "PUNCTUATION"))).toBe("punctuation");
    expect(categorize(rule("HE_VERB_AGR", "GRAMMAR", "grammar"))).toBe("grammar");
    expect(categorize(rule("EN_CONFUSED_THEN_THAN", "CONFUSED_WORDS"))).toBe("lexical");
    expect(categorize(rule("DE_VERBSTELLUNG_WORTSTELLUNG", "GRAMMAR"))).toBe("syntax");
    expect(categorize(rule("TOO_LONG_SENTENCE", "STYLE", "style"))).toBe("style");
    expect(categorize(rule("COLLOQUIAL", "COLLOQUIALISMS"))).toBe("register");
  });

  it("ignores choices that are not mistakes for a learner", () => {
    expect(categorize(rule("BRITISH_SPELLING", "AMERICAN_ENGLISH_STYLE"))).toBeNull();
    expect(categorize(rule("OXFORD_SPELLING_Z_NOT_S", "STYLE", "style"))).toBeNull();
    expect(categorize(rule("COMMA_COMPOUND_SENTENCE", "PUNCTUATION"))).toBeNull();
  });
});

const lt = (text: string, fragment: string, category: GrammarIssue["category"], ruleId = "R"): GrammarIssue => {
  const offset = text.indexOf(fragment);
  return { offset, length: fragment.length, fragment, category, ruleId, message: "msg", replacements: ["fix"], source: "languagetool" };
};

describe("mergeIssues", () => {
  const text = "Yesterday I go to the cinema and I have saw a very good film.";

  it("keeps automatic issues and adds AI issues where the checker found nothing", () => {
    const issues = mergeIssues(text, [lt(text, "have saw", "grammar")], [
      { fragment: "go", category: "grammar", hint: "Tempo verbale?", explanation: "Past simple", correction: "went" },
    ]);
    expect(issues.map((i) => [i.fragment, i.source])).toEqual([
      ["go", "ai"],
      ["have saw", "languagetool"],
    ]);
    expect(issues.every((i) => i.revealed === false)).toBe(true);
  });

  it("uses an overlapping AI issue to explain the automatic one instead of duplicating it", () => {
    const issues = mergeIssues(text, [lt(text, "have saw", "grammar")], [
      { fragment: "have saw", category: "grammar", hint: "h", explanation: "Il participio di see è seen", correction: "saw" },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ source: "languagetool", explanation: "Il participio di see è seen", correction: "saw" });
  });

  it("drops AI issues whose fragment is not in the text rather than guessing a position", () => {
    const issues = mergeIssues(text, [], [{ fragment: "has seen", category: "grammar", hint: "h", explanation: "e", correction: "c" }]);
    expect(issues).toEqual([]);
  });

  it("gives stable ids, so the same error is recognised across checks", () => {
    const a = mergeIssues(text, [lt(text, "have saw", "grammar")], []);
    const b = mergeIssues(`Hello. ${text}`, [lt(`Hello. ${text}`, "have saw", "grammar")], []);
    expect(a[0]!.id).toBe(b[0]!.id);
    expect(a[0]!.offset).not.toBe(b[0]!.offset);
  });
});

describe("publicIssue", () => {
  const [issue] = mergeIssues("I have saw it.", [lt("I have saw it.", "have saw", "grammar")], []);

  it("hides the correction until it is revealed or the text is submitted", () => {
    expect(publicIssue(issue!, false)).toMatchObject({ correction: null, explanation: null, canReveal: true });
    expect(publicIssue({ ...issue!, revealed: true }, false)).toMatchObject({ correction: "fix", canReveal: false });
    expect(publicIssue(issue!, true)).toMatchObject({ correction: "fix", canReveal: false });
  });
});

describe("scoring", () => {
  it("weights errors by category per 100 words", () => {
    expect(errorDensity([{ category: "grammar" }, { category: "spelling" }, { category: "style" }], 50)).toBe(3.5);
    expect(errorDensity([], 0)).toBe(0);
  });

  it("rewards accuracy, length within range, variety and connectors", () => {
    const m = textMetrics(
      "I live in Rome. However, I work in Milan, so I travel every week. Moreover, I like trains because I can read.",
      "en",
    );
    const good = measuredScores(m, 0, { cefr: "A2", words: { min: 15, max: 40 } });
    expect(good.accuracy).toBe(1);
    expect(good.length).toBe(1);
    expect(good.connectors).toBe(1);
    const short = measuredScores(m, 6, { cefr: "A2", words: { min: 60, max: 100 } });
    expect(short.length).toBeLessThan(0.5);
    expect(short.accuracy).toBe(0.5);
    expect(short.total).toBeLessThan(good.total);
  });
});

describe("textMetrics", () => {
  it("counts words, sentences, paragraphs and connectors in the target language", () => {
    const m = textMetrics("Ich wohne in Berlin. Außerdem arbeite ich dort, weil es mir gefällt.\n\nTrotzdem vermisse ich Italien.", "de");
    expect(m.words).toBe(16);
    expect(m.sentences).toBe(3);
    expect(m.paragraphs).toBe(2);
    expect(m.connectors).toEqual(expect.arrayContaining(["außerdem", "weil", "trotzdem"]));
  });
});

/** Words with timings: [word, start, end, probability]. */
const words = (spec: [string, number, number, number?][]): TranscriptWord[] => spec.map(([w, start, end, p]) => ({ w, start, end, p: p ?? 0.95 }));

describe("speech metrics", () => {
  it("measures pauses, runs and fillers", () => {
    const t = { words: words([["I", 0, 0.2], ["think", 0.2, 0.5], ["um", 1.0, 1.3], ["that", 2.6, 2.9], ["it", 2.9, 3.0], ["works", 3.0, 3.4]]) };
    const f = fluencyMetrics(t, "en");
    expect(f.fillers).toBe(1);
    expect(f.pauses).toBe(2);
    expect(f.longPauses).toBe(1);
    expect(f.words).toBe(5);
    expect(f.score).toBeGreaterThan(0);
    expect(f.score).toBeLessThanOrEqual(1);
  });

  it("flags words the recogniser was unsure about", () => {
    const c = clarityMetrics({ words: words([["hello", 0, 0.4, 0.98], ["wurld", 0.5, 0.9, 0.3]]) });
    expect(c.unclearWords.map((w) => w.word)).toEqual(["wurld"]);
    expect(c.meanConfidence).toBeCloseTo(0.64, 2);
  });

  it("aligns a reading with the expected text", () => {
    const r = alignReadAloud("The cat sat on the mat.", { words: words([["The", 0, 0.2], ["cat", 0.2, 0.5], ["set", 0.5, 0.8], ["on", 0.8, 1], ["mat", 1.1, 1.5]]) });
    const status = Object.fromEntries(r.words.filter((w) => w.expected).map((w) => [`${w.expected}`, w.status]));
    expect(r.words.find((w) => w.expected === "cat")!.status).toBe("ok");
    expect(["close", "substituted"]).toContain(r.words.find((w) => w.expected === "sat")!.status);
    expect(r.words.filter((w) => w.status === "omitted")).toHaveLength(1);
    expect(status["mat."]).toBe("ok");
    expect(r.accuracy).toBeGreaterThan(0.5);
    expect(r.accuracy).toBeLessThan(1);
  });

  it("reports the written words, with capitals, punctuation and contractions", () => {
    const r = alignReadAloud("Hello, I'm Tom — twenty-five.", { words: words([["Hello,", 0, 0.4], ["I'm", 0.5, 0.7], ["Tom", 0.7, 1], ["twenty", 1.2, 1.5]]) });
    expect(r.words.map((w) => [w.expected, w.status])).toEqual([
      ["Hello,", "ok"],
      ["I'm", "ok"],
      ["Tom", "ok"],
      ["—", "ok"],
      ["twenty-five.", "close"],
    ]);
  });
});
