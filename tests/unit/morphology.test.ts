/**
 * Morphological analysis: Italian descriptions of forms, lemma matching, sentence extraction,
 * and the content check that keeps the published analysis in step with the texts.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { describeForm, frequencyLabel, headLemma, lemmaKey, sentenceAround, tokenAt, type AnalyzedToken } from "@/lib/morphology";
import { validateNlp } from "@/content/validate";
import { compileCourse } from "@/content/compile";
import { COURSES } from "@/content/registry";
import { loadCourseNlp } from "@/content/nlp";
import { readingHash } from "@/content/reading-hash";

const tok = (t: Partial<AnalyzedToken>): AnalyzedToken => ({ s: 0, e: 1, l: "x", p: "X", ...t });

describe("describeForm", () => {
  it("names tenses the way learners of each language meet them", () => {
    expect(describeForm(tok({ p: "VERB", m: "Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" }), "es")).toBe("3ª persona singolare, pretérito indefinido indicativo");
    expect(describeForm(tok({ p: "VERB", m: "Mood=Sub|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" }), "de")).toBe("3ª persona singolare, Konjunktiv II");
    expect(describeForm(tok({ p: "VERB", m: "Mood=Sub|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin" }), "es")).toBe("1ª persona singolare, presente del congiuntivo");
    expect(describeForm(tok({ p: "VERB", m: "Tense=Pres|VerbForm=Part" }), "en")).toBe("forma in -ing (participio presente)");
    expect(describeForm(tok({ p: "VERB", m: "VerbForm=Part" }), "de")).toBe("participio passato");
  });

  it("describes Russian aspect and past-tense gender", () => {
    expect(describeForm(tok({ p: "VERB", m: "Aspect=Perf|Gender=Fem|Mood=Ind|Number=Sing|Tense=Past|VerbForm=Fin|Voice=Act" }), "ru")).toBe("aspetto perfettivo, femminile singolare, passato indicativo");
  });

  it("describes case, gender and number of nouns and articles", () => {
    expect(describeForm(tok({ p: "NOUN", m: "Case=Dat|Gender=Fem|Number=Sing" }), "de")).toBe("dativo, femminile, singolare");
    expect(describeForm(tok({ p: "DET", m: "Case=Nom|Definite=Def|Gender=Fem|Number=Sing|PronType=Art" }), "de")).toBe("articolo determinativo, nominativo, femminile, singolare");
    expect(describeForm(tok({ p: "NOUN", m: "Animacy=Inan|Case=Ins|Gender=Masc|Number=Sing" }), "ru")).toBe("strumentale, maschile, singolare, inanimato");
  });

  it("uses Wiktionary's tags when they corrected the lemma", () => {
    expect(describeForm(tok({ p: "VERB", m: "VerbForm=Fin", src: "wiktionary", wt: ["third-person", "singular", "present", "indicative"] }), "es")).toBe("3ª persona, singolare, presente, indicativo");
  });

  it("returns null when there is nothing to say", () => {
    expect(describeForm(tok({ p: "ADV" }), "en")).toBeNull();
  });
});

describe("helpers", () => {
  it("matches lemmas without article, stress marks or case", () => {
    expect(lemmaKey("die Heizung")).toBe("heizung");
    expect(lemmaKey("молоко́")).toBe("молоко");
    expect(lemmaKey("to give up")).toBe("give up");
    expect(lemmaKey("El Barrio")).toBe("barrio");
  });

  it("uses the verb of a separable or phrasal verb as head lemma", () => {
    expect(headLemma(tok({ l: "auf", k: "aufstehen", kp: 1 }))).toBe("aufstehen");
    expect(headLemma(tok({ l: "stehen" }))).toBe("stehen");
  });

  it("finds the token at an offset", () => {
    const tokens = [tok({ s: 0, e: 3, l: "ich" }), tok({ s: 4, e: 9, l: "gehen" })];
    expect(tokenAt(tokens, 5)?.l).toBe("gehen");
    expect(tokenAt(tokens, 3)).toBeNull();
    expect(tokenAt(undefined, 0)).toBeNull();
  });

  it("extracts the sentence around a span", () => {
    const text = "Er kam spät. Dann stand er auf und ging. Ende";
    const at = text.indexOf("stand");
    expect(sentenceAround(text, at, at + 5)).toBe("Dann stand er auf und ging.");
    expect(sentenceAround(text, text.indexOf("Ende"), text.length)).toBe("Ende");
  });

  it("labels word frequency", () => {
    expect(frequencyLabel(undefined)).toBeNull();
    expect(frequencyLabel(6.5)).toMatch(/\S/);
    expect(frequencyLabel(2)).not.toBe(frequencyLabel(6.5));
  });
});

describe("validateNlp", () => {
  const def = COURSES.find((c) => c.code === "de")!;
  const course = compileCourse(def);
  const nlp = loadCourseNlp("de")!;

  it("accepts the committed analysis", () => {
    expect(validateNlp(course, nlp, readingHash).errors).toEqual([]);
  });

  it("rejects a missing or stale analysis", () => {
    expect(validateNlp(course, null, readingHash).errors[0]).toMatch(/nlp:analyze/);
    const changed = { ...course, readings: course.readings.map((r, i) => (i === 0 ? { ...r, title: `${r.title}!` } : r)) };
    expect(validateNlp(changed, nlp, readingHash).errors.some((e) => e.includes("out of date"))).toBe(true);
  });

  it("rejects tokens outside the text", () => {
    const [id, first] = Object.entries(nlp.texts)[0]!;
    const broken = { ...nlp, texts: { ...nlp.texts, [id]: { ...first, title: [...first.title, tok({ s: 0, e: 10_000 })] } } };
    expect(validateNlp(course, broken, readingHash).errors.some((e) => e.includes("outside the title"))).toBe(true);
  });
});

describe("hand-reviewed corrections", () => {
  it("are applied by the analysis and described from their tags", async () => {
    const analysis = (await import("@/content/languages/es/reading-analysis.json")).default as unknown as {
      texts: Record<string, { paragraphs: AnalyzedToken[][] }>;
    };
    const tok = analysis.texts["niebla"]?.paragraphs[0]?.find((t) => t.l === "quedar");
    expect(tok).toMatchObject({ p: "VERB", src: "review" });
    expect(tok?.c).toBeUndefined();
    expect(describeForm(tok!, "es")).toBe("3ª persona, singolare, pretérito indefinido, indicativo, riflessivo, con pronome enclitico");
  });

  it("every correction names a form that exists in its reading", () => {
    for (const code of ["en", "es", "de", "ru"]) {
      const file = path.join(process.cwd(), "src/content/languages", code, "analysis-corrections.json");
      const corrections: { reading: string; form: string }[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).corrections : [];
      const def = COURSES.find((c) => c.code === code)!;
      for (const c of corrections) {
        const r = (def.readings ?? []).find((x) => x.id === c.reading);
        expect(r, `${code} ${c.reading}`).toBeDefined();
        const text = [r!.title, ...r!.paragraphs.map((p) => p.text)].join(" ").toLocaleLowerCase();
        expect(text, `${code} ${c.reading} ${c.form}`).toContain(c.form.toLocaleLowerCase());
      }
    }
  });
});

