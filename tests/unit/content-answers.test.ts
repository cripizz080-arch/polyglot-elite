import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/registry";
import { compileCourse } from "@/content/compile";
import { evaluate, type EvalContext } from "@/server/engine/evaluate";

/**
 * Every authored exercise must accept its own answers and reject the errors it lists:
 * a typo in an accepted answer, or a common error that normalisation makes identical to
 * a right answer, would otherwise only show up when a learner is marked wrong.
 */
describe.each(COURSES.map((def) => [def.code, def] as const))("authored answers (%s)", (_code, def) => {
  const course = compileCourse(def);
  const { script, orthography } = course.course.config;
  const failures: string[] = [];

  for (const ex of course.exercises) {
    if (ex.origin !== "authored") continue;
    const ctx: EvalContext = { nativeLanguage: "it", usesSpaces: script.usesSpaces, diacritics: orthography.diacritics, skill: ex.skill };
    const p = ex.payload;
    const expectVerdict = (answer: unknown, wantCorrect: boolean, label: string) => {
      const { verdict } = evaluate(p, answer, ctx);
      const ok = wantCorrect ? verdict !== "incorrect" : verdict !== "correct";
      if (!ok) failures.push(`${ex.id} ${label} ${JSON.stringify(answer)} → ${verdict}`);
    };
    if (p.type === "choice") expectVerdict({ index: p.answer }, true, "answer");
    if (p.type === "order") expectVerdict({ tokens: p.tokens }, true, "tokens");
    if (p.type === "cloze" || p.type === "translate") {
      for (const a of p.answers) expectVerdict({ text: a }, true, "accepted");
      for (const e of p.commonErrors) expectVerdict({ text: e.answer }, false, "common error");
    }
  }

  it("accepts every listed answer and rejects every listed error", () => {
    expect(failures).toEqual([]);
  });
});
