/**
 * Listening Lab without a database: grading of word recognition and dictation, the content
 * rules every listening must pass, the audio fingerprint and the "what next" suggestion.
 */
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/registry";
import { compileCourse, type CompiledCourse } from "@/content/compile";
import { validateCourse } from "@/content/validate";
import { listeningAudioHash } from "@/content/listening-audio";
import { evaluate, type EvalContext } from "@/server/engine/evaluate";
import { exercisePayloadSchema, type ExercisePayload } from "@/content/types";
import { listeningTasks } from "@/content/dsl";
import { suggestNext } from "@/server/services/listening";

const es: EvalContext = { nativeLanguage: "it", usesSpaces: true, diacritics: true, skill: "listening" };
const L = listeningTasks("es");
const payload = (d: { payload: unknown }) => exercisePayloadSchema.parse(d.payload) as ExercisePayload;

describe("word recognition (select)", () => {
  const words = payload(L.words("t", { options: ["andén", "billete", "tren", "avión", "taxi"], heard: [0, 1, 2], why: "w" }));

  it("is correct only with every heard word and no distractor", () => {
    expect(evaluate(words, { indices: [2, 0, 1] }, es)).toMatchObject({ verdict: "correct", score: 1 });
  });
  it("gives partial credit for a missed word and names it", () => {
    const r = evaluate(words, { indices: [0, 1] }, es);
    expect(r.verdict).toBe("almost");
    expect(r.score).toBeCloseTo(2 / 3);
    expect(r.feedback).toContain("«tren»");
    expect(r.optionResults).toEqual({ correct: [0, 1], missed: [2], wrong: [] });
  });
  it("never rewards ticking every option", () => {
    const r = evaluate(words, { indices: [0, 1, 2, 3, 4] }, es);
    expect(r.score).toBeCloseTo(1 / 3);
    expect(r.verdict).toBe("incorrect");
    expect(r.feedback).toContain("«avión»");
  });
});

describe("dictation", () => {
  const line = "Con tarjeta. ¿De qué andén sale?";
  const dict = payload(L.dict("t", 0, line, "w"));

  it("accepts the line regardless of case and punctuation", () => {
    expect(evaluate(dict, { text: "con tarjeta de qué andén sale" }, es)).toMatchObject({ verdict: "correct", score: 1 });
  });
  it("treats missing accents as a writing error, not a listening one", () => {
    const r = evaluate(dict, { text: "Con tarjeta. ¿De que anden sale?" }, es);
    expect(r).toMatchObject({ verdict: "almost", errorType: "accent" });
    expect(r.feedback).toMatch(/sentito tutte le parole/);
  });
  it("marks a misheard word as a comprehension error", () => {
    const r = evaluate(dict, { text: "Con tarjeta. ¿De qué tren sale?" }, es);
    expect(r.errorType).toBe("comprehension");
    expect(r.feedback).not.toMatch(/sentito tutte le parole/);
  });
  it("grades a mostly wrong transcript as incorrect", () => {
    expect(evaluate(dict, { text: "No sé nada" }, es).verdict).toBe("incorrect");
  });
});

describe("listening content rules", () => {
  const fresh = (): CompiledCourse => compileCourse(COURSES.find((c) => c.code === "es")!);
  const errorsAfter = (edit: (c: CompiledCourse) => void) => {
    const c = fresh();
    edit(c);
    return validateCourse(c).errors.join("\n");
  };

  it("every course ships listenings from A1 to C2 that pass validation", () => {
    for (const def of COURSES.filter((d) => d.status === "available")) {
      const c = compileCourse(def);
      expect(new Set(c.listenings.map((l) => l.cefr))).toEqual(new Set(["A1", "A2", "B1", "B2", "C1", "C2"]));
      expect(validateCourse(c).errors.filter((e) => e.includes(".l."))).toEqual([]);
    }
  });
  it("refuses two speakers with the same voice", () => {
    expect(
      errorsAfter((c) => {
        const l = c.listenings.find((x) => x.speakers.length > 1)!;
        l.speakers[1]!.voice = l.speakers[0]!.voice;
      }),
    ).toMatch(/share a voice/);
  });
  it("refuses a dictation whose answer is not the line", () => {
    expect(
      errorsAfter((c) => {
        const t = c.listenings[0]!.tasks.find((x) => x.kind === "dictation")!;
        if (t.payload.type === "dictation") t.payload.answers = ["Otra frase distinta."];
      }),
    ).toMatch(/first accepted answer must be the text/);
  });
  it("refuses a distractor that is actually said", () => {
    expect(
      errorsAfter((c) => {
        const l = c.listenings[0]!;
        const t = l.tasks.find((x) => x.kind === "words")!;
        if (t.payload.type === "select") {
          const said = l.lines[0]!.text.split(/[\s,.;:¿?¡!]+/).find((w) => w.length > 3)!;
          t.payload.options.push(said);
        }
      }),
    ).toMatch(/is actually said/);
  });
  it("refuses a listening that trains fewer than four skills", () => {
    expect(
      errorsAfter((c) => {
        const l = c.listenings[0]!;
        l.tasks = l.tasks.filter((t) => t.kind === "detail" || t.kind === "gist");
      }),
    ).toMatch(/at least 4 different listening skills/);
  });
  it("refuses a glossary word that is never said", () => {
    expect(
      errorsAfter((c) => {
        c.listenings[0]!.glossary[0]!.match = ["palabrainexistente"];
      }),
    ).toMatch(/is not said in the listening/);
  });
});

describe("audio fingerprint", () => {
  const l = compileCourse(COURSES.find((c) => c.code === "es")!).listenings[0]!;
  const base = listeningAudioHash(l);

  it("ignores translations: editing them needs no new audio", () => {
    const copy = structuredClone(l);
    copy.lines[0]!.translation = { it: "altra traduzione" };
    expect(listeningAudioHash(copy)).toBe(base);
  });
  it("changes with the words, the voice or the pace", () => {
    const text = structuredClone(l);
    text.lines[0]!.text += " Gracias.";
    const pace = structuredClone(l);
    pace.pace = pace.pace === "slow" ? "fast" : "slow";
    expect(listeningAudioHash(text)).not.toBe(base);
    expect(listeningAudioHash(pace)).not.toBe(base);
  });
});

describe("suggestNext", () => {
  const item = (id: string, cefr: "A1" | "A2" | "B1", o: Partial<{ done: boolean; firstScore: number; unaided: boolean; fit: "easy" | "recommended" | "challenging" }> = {}) => ({
    id,
    title: id,
    cefr,
    fit: o.fit ?? "recommended",
    done: o.done ?? false,
    firstScore: o.firstScore ?? null,
    unaided: o.unaided ?? null,
  });

  it("starts with something at the learner's level", () => {
    const s = suggestNext([item("a", "A1", { fit: "easy" }), item("b", "A2")], "A2");
    expect(s).toMatchObject({ id: "b", rate: 1 });
  });
  it("after a weak round stays at that level and slows down", () => {
    const s = suggestNext([item("a", "A2", { done: true, firstScore: 0.4, unaided: true }), item("b", "B1"), item("c", "A1", { fit: "easy" })], "A2");
    expect(s).toMatchObject({ id: "c", rate: 0.85 });
  });
  it("counts a round that needed the transcript as not yet secure", () => {
    const s = suggestNext([item("a", "A2", { done: true, firstScore: 1, unaided: false }), item("b", "A2")], "A2");
    expect(s?.rate).toBe(0.85);
  });
  it("returns nothing when everything has been heard", () => {
    expect(suggestNext([item("a", "A1", { done: true, firstScore: 1, unaided: true })], "A1")).toBeNull();
  });
});
