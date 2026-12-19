import { describe, expect, it } from "vitest";
import { evaluate, type EvalContext } from "@/server/engine/evaluate";
import { exercisePayloadSchema, type ExercisePayload } from "@/content/types";
import { cloze, translate, order, choice, match, speak } from "@/content/dsl";

const es: EvalContext = { nativeLanguage: "it", usesSpaces: true, diacritics: true, skill: "grammar" };
const ja: EvalContext = { nativeLanguage: "it", usesSpaces: false, diacritics: false, skill: "writing" };
const payload = (d: { payload: unknown }) => exercisePayloadSchema.parse(d.payload) as ExercisePayload;

const tengo = payload(
  cloze("x", "grammar", ["t"], { text: "___ dieciocho años.", answers: ["Tengo"], why: "tener", errors: [["Soy", "grammar", "Usa tener"]] }),
);

describe("evaluate · free text", () => {
  it("accepts the right answer regardless of case and punctuation", () => {
    expect(evaluate(tengo, { text: " tengo " }, es)).toMatchObject({ verdict: "correct", score: 1, errorType: null });
  });
  it("returns targeted feedback for a known mistake", () => {
    const r = evaluate(tengo, { text: "Soy" }, es);
    expect(r).toMatchObject({ verdict: "incorrect", errorType: "grammar", feedback: "Usa tener" });
    expect(r.explanation).toBe("tener");
  });
  it("treats accent-only mistakes as 'almost'", () => {
    const tu = payload(cloze("x", "grammar", ["t"], { text: "___ eres", answers: ["Tú"], why: "w" }));
    expect(evaluate(tu, { text: "Tu" }, es)).toMatchObject({ verdict: "almost", errorType: "accent" });
  });
  it("treats a one-letter slip in a long word as spelling, but not in short words", () => {
    const t = payload(translate("x", "writing", ["t"], { src: "diciassette", answers: ["diecisiete"], why: "w" }));
    expect(evaluate(t, { text: "diecisiete" }, es).verdict).toBe("correct");
    expect(evaluate(t, { text: "dieciseite" }, es)).toMatchObject({ verdict: "almost", errorType: "spelling" });
    expect(evaluate(t, { text: "dieciocho" }, es)).toMatchObject({ verdict: "incorrect" });
    expect(evaluate(t, { text: "diecisiet" }, es)).toMatchObject({ verdict: "almost", errorType: "spelling" });
    const soy = payload(cloze("x", "grammar", ["t"], { text: "Yo ___", answers: ["soy"], why: "w" }));
    expect(evaluate(soy, { text: "son" }, es).verdict).toBe("incorrect");
  });
  it("flags word-order errors as syntax", () => {
    const t = payload(translate("x", "writing", ["t"], { src: "due libri vecchi", answers: ["two old books"], why: "w" }));
    expect(evaluate(t, { text: "two books old" }, { ...es, diacritics: false })).toMatchObject({ verdict: "incorrect", errorType: "syntax" });
  });
  it("is strict for scripts without spaces", () => {
    const t = payload(translate("x", "writing", ["t"], { src: "casa", answers: ["いえ"], why: "w" }));
    expect(evaluate(t, { text: "いえ" }, ja).verdict).toBe("correct");
    expect(evaluate(t, { text: "いお" }, ja).verdict).toBe("incorrect");
  });
  it("returns an empty-answer message", () => {
    expect(evaluate(tengo, { text: "  " }, es)).toMatchObject({ verdict: "incorrect", feedback: "Nessuna risposta." });
  });
});

describe("evaluate · structured exercises", () => {
  const c = payload(choice("x", "grammar", ["t"], { q: "q", options: ["a", "b", "c"], why: "w", wrong: { 2: ["lexical", "no c"] } }));
  it("grades choices by original index with per-option feedback", () => {
    expect(evaluate(c, { index: 0 }, es).verdict).toBe("correct");
    expect(evaluate(c, { index: 2 }, es)).toMatchObject({ verdict: "incorrect", errorType: "lexical", feedback: "no c" });
  });
  it("grades word order", () => {
    const o = payload(order("x", ["t"], { tokens: ["Ellos", "son", "estudiantes"], distractors: ["sois"], tr: "t", why: "w" }));
    expect(evaluate(o, { tokens: ["Ellos", "son", "estudiantes"] }, es).verdict).toBe("correct");
    expect(evaluate(o, { tokens: ["son", "Ellos", "estudiantes"] }, es)).toMatchObject({ verdict: "incorrect", errorType: "syntax" });
    expect(evaluate(o, { tokens: ["Ellos", "sois", "estudiantes"] }, es).errorType).toBe("grammar");
  });
  it("gives partial credit for matches and ignores duplicate right ids", () => {
    const m = payload(match("x", ["t"], [["a", "A"], ["b", "B"], ["c", "C"], ["d", "D"]], "w"));
    expect(evaluate(m, { pairs: [[0, 0], [1, 1], [2, 2], [3, 3]] }, es)).toMatchObject({ verdict: "correct", score: 1 });
    const r = evaluate(m, { pairs: [[0, 0], [1, 0], [2, 3], [3, 2]] }, es);
    expect(r.score).toBe(0.25);
    expect(r.pairResults).toEqual([true, false, false, false]);
  });
  it("grades speech transcripts by similarity and supports skipping", () => {
    const sp = payload(speak("x", ["t"], { text: "Me llamo Ana.", tr: "t", why: "w" }));
    expect(evaluate(sp, { transcript: "me llamo ana" }, es).verdict).toBe("correct");
    expect(evaluate(sp, { transcript: "me llamo anna" }, es).verdict).toBe("correct");
    expect(evaluate(sp, { transcript: "no sé" }, es)).toMatchObject({ verdict: "incorrect", errorType: "pronunciation" });
    expect(evaluate(sp, { skipped: true }, es).verdict).toBe("skipped");
  });
  it("rejects malformed answers", () => {
    expect(() => evaluate(c, { text: "a" }, es)).toThrow();
  });
});

describe("explicit 'I don't know'", () => {
  it("is graded as wrong with the canonical answer and no invented error type", async () => {
    const { evaluate } = await import("@/server/engine/evaluate");
    const r = evaluate(
      { type: "choice", instruction: { it: "x" }, explanation: { it: "perché" }, prompt: "?", promptIsNative: false, options: ["a", "b"], answer: 1, optionFeedback: [] } as never,
      { dontKnow: true },
      { nativeLanguage: "it", usesSpaces: true, diacritics: true, skill: "grammar" },
    );
    expect(r.verdict).toBe("incorrect");
    expect(r.errorType).toBeNull();
    expect(r.expected).toBe("b");
  });
});

describe("describeAnswer", () => {
  const ctx = { nativeLanguage: "it", usesSpaces: true, diacritics: true, extraIgnoredChars: "", skill: "vocabulary" as const };
  const base = { prompt: "", promptIsNative: true, explanation: { it: "x" }, instructions: { it: "" } };
  it("shows the chosen option text, not its index", async () => {
    const { describeAnswer } = await import("@/server/engine/evaluate");
    const p = { ...base, type: "choice", options: ["libro", "no"], answer: 1, optionFeedback: [] } as never;
    expect(describeAnswer(p, { index: 0 }, ctx)).toBe("libro");
    expect(describeAnswer(p, { dontKnow: true }, ctx)).toBe("(non lo so)");
  });
  it("lists only wrong pairings for matching", async () => {
    const { describeAnswer } = await import("@/server/engine/evaluate");
    const p = { ...base, type: "match", pairs: [{ left: "нет", right: { it: "no" } }, { left: "вот", right: { it: "ecco" } }, { left: "мама", right: { it: "mamma" } }] } as never;
    expect(describeAnswer(p, { pairs: [[0, 1], [1, 0], [2, 2]] }, ctx)).toBe("нет = ecco; вот = no");
  });
});

describe("choice options in the learner's language", () => {
  it("marks the expected answer as native so the UI does not tag it as target language", async () => {
    const { toPublic } = await import("@/server/engine/public-view");
    const p = payload(choice("x", "reading", ["t"], { q: "Che lavoro fa?", native: true, nativeOptions: true, options: ["È insegnante", "È medico"], why: "…" }));
    expect(evaluate(p, { index: 1 }, es)).toMatchObject({ verdict: "incorrect", expected: "È insegnante", expectedIsNative: true });
    expect(toPublic(p, "seed", "it")).toMatchObject({ optionsNative: true });
    const target = payload(choice("y", "grammar", ["t"], { q: "¿___?", options: ["Soy", "Estoy"], why: "…" }));
    expect(evaluate(target, { index: 0 }, es).expectedIsNative).toBeUndefined();
  });
});
