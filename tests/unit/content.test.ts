import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/registry";
import { compileCourse } from "@/content/compile";
import { validateCourse } from "@/content/validate";
import { toPublic } from "@/server/engine/public-view";
import { evaluate } from "@/server/engine/evaluate";
import type { ExercisePayload } from "@/content/types";

describe("course content quality gate", () => {
  for (const def of COURSES) {
    it(`${def.code} compiles and passes validation`, () => {
      const c = compileCourse(def);
      const report = validateCourse(c);
      expect(report.errors).toEqual([]);
      expect(c.levels).toHaveLength(7);
    });
  }

  it("available courses cover A0 and have placement items for every level", () => {
    for (const def of COURSES.filter((d) => d.status === "available")) {
      const c = compileCourse(def);
      expect(c.lessons.some((l) => l.cefr === "A0")).toBe(true);
      for (const cefr of ["A1", "A2", "B1", "B2", "C1", "C2"]) expect(c.placement.filter((p) => p.cefr === cefr).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("the reading library runs from A1 to C2 in level order, with unique ids", () => {
    for (const def of COURSES.filter((d) => d.status === "available")) {
      const c = compileCourse(def);
      const levels = c.readings.map((r) => r.cefr);
      for (const cefr of ["A1", "A2", "B1", "B2", "C1", "C2"]) expect(levels, `${def.code} ${cefr}`).toContain(cefr);
      const order = ["A1", "A2", "B1", "B2", "C1", "C2"];
      const idx = levels.map((l) => order.indexOf(l));
      expect(idx, def.code).toEqual([...idx].sort((a, b) => a - b));
      expect(c.readings.map((r) => r.position)).toEqual(c.readings.map((_, i) => i));
      expect(new Set(c.readings.map((r) => r.id)).size).toBe(c.readings.length);
    }
  });

  it("compilation is deterministic (stable checksum)", () => {
    for (const def of COURSES) expect(compileCourse(def).checksum).toBe(compileCourse(def).checksum);
  });

  it("public views never leak the answer key", () => {
    for (const def of COURSES) {
      for (const ex of compileCourse(def).exercises) {
        const view = toPublic(ex.payload, "seed", "it") as unknown as Record<string, unknown>;
        const json = JSON.stringify(view);
        expect(json).not.toContain('"answer"');
        expect(json).not.toContain('"answers"');
        expect(json).not.toContain('"commonErrors"');
        expect(json).not.toContain('"explanation"');
      }
    }
  });

  it("every lesson starts with theory unless it is a test", () => {
    for (const def of COURSES) for (const l of compileCourse(def).lessons) if (l.kind === "lesson") expect(l.explanation.length).toBeGreaterThan(0);
  });
});

describe("every exercise is solvable with its own key", () => {
  // Guards against keys that the grader would reject (normalisation, scripts, stress marks…).
  const solve = (p: ExercisePayload): unknown => {
    switch (p.type) {
      case "choice":
        return { index: p.answer };
      case "cloze":
      case "translate":
      case "dictation":
        return { text: p.answers[0] };
      case "order":
        return { tokens: p.tokens };
      case "match":
        return { pairs: p.pairs.map((_, i) => [i, i]) };
      case "speak":
        return { transcript: p.text };
    }
  };
  for (const def of COURSES) {
    it(`${def.code}: all lesson, test and placement items accept their answers`, () => {
      const c = compileCourse(def);
      const ctx = {
        nativeLanguage: "it",
        usesSpaces: def.config.script.usesSpaces,
        diacritics: def.config.orthography.diacritics,
        extraIgnoredChars: def.config.orthography.extraIgnoredChars,
      };
      const items = [...c.exercises.map((e) => ({ id: e.id, skill: e.skill, payload: e.payload })), ...c.placement];
      const failures = items.filter((x) => evaluate(x.payload, solve(x.payload), { ...ctx, skill: x.skill }).verdict !== "correct").map((x) => x.id);
      expect(failures).toEqual([]);
      // every accepted alternative must also be graded correct
      const altFailures = items.flatMap((x) =>
        "answers" in x.payload ? x.payload.answers.filter((a) => evaluate(x.payload, { text: a }, { ...ctx, skill: x.skill }).verdict !== "correct").map((a) => `${x.id}: ${a}`) : [],
      );
      expect(altFailures).toEqual([]);
    });
  }
});
