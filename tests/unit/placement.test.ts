import { describe, expect, it } from "vitest";
import { estimateAbility, levelFromTheta, selectNextItem, shouldStop, buildResult, MAX_ITEMS } from "@/server/engine/placement";
import { LEVEL_DIFFICULTY } from "@/content/cefr";
import type { Cefr, PlacementResponse, Skill } from "@/server/db/schema";
import { seededRandom } from "@/lib/text";

const levels = Object.keys(LEVEL_DIFFICULTY) as Exclude<Cefr, "A0">[];
const skills: Skill[] = ["grammar", "vocabulary", "reading", "listening", "grammar"];
const bank = levels.flatMap((cefr) => skills.map((skill, i) => ({ id: `${cefr}-${i}`, cefr, skill, difficulty: LEVEL_DIFFICULTY[cefr] })));

/** Simulates a learner who knows everything up to `trueLevel` (with 10% noise). */
function simulate(trueLevel: number, seed: string) {
  const rand = seededRandom(seed);
  const responses: PlacementResponse[] = [];
  while (!shouldStop(responses)) {
    const item = selectNextItem(responses, bank, rand);
    if (!item) break;
    const idx = levels.indexOf(item.cefr as Exclude<Cefr, "A0">);
    let correct = idx <= trueLevel;
    if (rand() < 0.1) correct = !correct;
    responses.push({ itemId: item.id, difficulty: item.difficulty, skill: item.skill, cefr: item.cefr, correct });
  }
  return { responses, result: buildResult(responses) };
}

describe("adaptive placement", () => {
  it("EAP estimate moves with the answers and stays finite", () => {
    expect(estimateAbility([]).theta).toBeCloseTo(0, 5);
    const allRight = estimateAbility(bank.slice(0, 10).map((b) => ({ difficulty: b.difficulty, correct: true })));
    const allWrong = estimateAbility(bank.slice(0, 10).map((b) => ({ difficulty: b.difficulty, correct: false })));
    expect(allRight.theta).toBeGreaterThan(0);
    expect(allWrong.theta).toBeLessThan(-1);
    expect(Number.isFinite(allRight.se)).toBe(true);
  });
  it("maps ability to CEFR levels", () => {
    expect(levelFromTheta(-4)).toBe("A0");
    expect(levelFromTheta(4)).toBe("C2");
    expect(levelFromTheta(0.2)).toBe("B1");
    expect(levelFromTheta(-0.2)).toBe("A2");
  });
  it("never repeats an item and respects the length limits", () => {
    const { responses } = simulate(2, "repeat");
    expect(new Set(responses.map((r) => r.itemId)).size).toBe(responses.length);
    expect(responses.length).toBeGreaterThanOrEqual(10);
    expect(responses.length).toBeLessThanOrEqual(MAX_ITEMS);
  });
  it("places simulated learners within one level of their true level", () => {
    for (let trueLevel = 0; trueLevel < levels.length; trueLevel++) {
      for (const seed of ["a", "b", "c"]) {
        const { result } = simulate(trueLevel, `${seed}${trueLevel}`);
        const placed = levels.indexOf(result.level as Exclude<Cefr, "A0">);
        expect(Math.abs(placed - trueLevel), `true ${levels[trueLevel]} placed ${result.level}`).toBeLessThanOrEqual(1);
      }
    }
  });
  it("places a learner who fails everything at A0", () => {
    const responses: PlacementResponse[] = bank.slice(0, 10).map((b) => ({ itemId: b.id, difficulty: b.difficulty, skill: b.skill, cefr: b.cefr, correct: false }));
    expect(buildResult(responses).level).toBe("A0");
  });
  it("samples several skills", () => {
    const { responses } = simulate(3, "skills");
    expect(new Set(responses.map((r) => r.skill)).size).toBeGreaterThanOrEqual(3);
  });
});
