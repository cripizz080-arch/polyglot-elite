/**
 * Adaptive placement test (computerised adaptive testing, Rasch model).
 *
 * - Each item has a difficulty b (logits) derived from its CEFR level.
 * - P(correct | θ) = 1 / (1 + e^-(θ − b)).
 * - After each answer the ability θ is re-estimated by EAP (expected a posteriori)
 *   over a grid with a N(0, 1.5²) prior — stable even when all answers are right/wrong.
 * - The next item maximises Fisher information (b closest to θ), while rotating skills
 *   so that grammar, vocabulary, reading and listening are all sampled.
 * - Stops when the standard error is small enough (≥ MIN_ITEMS) or at MAX_ITEMS.
 * - Level = highest CEFR level whose items the learner would answer correctly with
 *   probability ≥ 60% (θ ≥ b + ln(0.6/0.4)), cross-checked with observed accuracy.
 */
import type { Cefr, PlacementResponse, PlacementResult, Skill } from "@/server/db/schema";
import { LEVEL_DIFFICULTY } from "@/content/cefr";

export const MIN_ITEMS = 10;
export const MAX_ITEMS = 18;
export const TARGET_SE = 0.5;
const MASTERY_OFFSET = Math.log(0.6 / 0.4);

const GRID: number[] = Array.from({ length: 121 }, (_, i) => -4 + i * (8 / 120));
const PRIOR_SD = 1.5;

const p = (theta: number, b: number) => 1 / (1 + Math.exp(-(theta - b)));

export function estimateAbility(responses: Pick<PlacementResponse, "difficulty" | "correct">[]): { theta: number; se: number } {
  const weights = GRID.map((th) => {
    let logL = -(th * th) / (2 * PRIOR_SD * PRIOR_SD);
    for (const r of responses) {
      const pr = p(th, r.difficulty);
      logL += Math.log(r.correct ? pr : 1 - pr);
    }
    return logL;
  });
  const max = Math.max(...weights);
  const post = weights.map((l) => Math.exp(l - max));
  const z = post.reduce((a, b) => a + b, 0);
  const theta = GRID.reduce((acc, th, i) => acc + th * post[i]!, 0) / z;
  const variance = GRID.reduce((acc, th, i) => acc + (th - theta) ** 2 * post[i]!, 0) / z;
  return { theta, se: Math.sqrt(variance) };
}

export function levelFromTheta(theta: number): Cefr {
  let level: Cefr = "A0";
  for (const [cefr, b] of Object.entries(LEVEL_DIFFICULTY) as [Exclude<Cefr, "A0">, number][]) {
    if (theta >= b + MASTERY_OFFSET) level = cefr;
  }
  return level;
}

export interface CandidateItem {
  id: string;
  difficulty: number;
  skill: Skill;
  cefr: Cefr;
}

export function shouldStop(responses: PlacementResponse[]): boolean {
  if (responses.length >= MAX_ITEMS) return true;
  if (responses.length < MIN_ITEMS) return false;
  return estimateAbility(responses).se <= TARGET_SE;
}

export function selectNextItem(
  responses: PlacementResponse[],
  bank: CandidateItem[],
  rand: () => number = Math.random,
): CandidateItem | null {
  const used = new Set(responses.map((r) => r.itemId));
  const available = bank.filter((i) => !used.has(i.id));
  if (available.length === 0) return null;

  // First item: start a little below the middle (A2/B1 boundary) — the test begins gently.
  const theta = responses.length === 0 ? -0.8 : estimateAbility(responses).theta;

  // Skill rotation: prefer the least-sampled skill among the most informative items.
  const skillCount = new Map<Skill, number>();
  for (const r of responses) skillCount.set(r.skill, (skillCount.get(r.skill) ?? 0) + 1);

  const scored = available
    .map((item) => {
      const pr = p(theta, item.difficulty);
      const information = pr * (1 - pr); // Fisher information of a Rasch item
      const skillPenalty = (skillCount.get(item.skill) ?? 0) * 0.02;
      return { item, score: information - skillPenalty + rand() * 0.005 };
    })
    .sort((a, b) => b.score - a.score);
  return scored[0]!.item;
}

export function buildResult(responses: PlacementResponse[]): PlacementResult {
  const { theta, se } = estimateAbility(responses);
  let level = levelFromTheta(theta);

  const perSkill: PlacementResult["perSkill"] = {};
  const perLevel: PlacementResult["perLevel"] = {};
  for (const r of responses) {
    const s = (perSkill[r.skill] ??= { correct: 0, total: 0 });
    s.total++;
    if (r.correct) s.correct++;
    const l = (perLevel[r.cefr] ??= { correct: 0, total: 0 });
    l.total++;
    if (r.correct) l.correct++;
  }

  // Evidence check: never place above a level where the learner got most items wrong.
  const order: Cefr[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  while (level !== "A0") {
    const obs = perLevel[level];
    if (obs && obs.total >= 2 && obs.correct / obs.total < 0.5) {
      const idx = order.indexOf(level);
      level = idx > 0 ? order[idx - 1]! : "A0";
    } else break;
  }

  return { theta, standardError: se, level, perSkill, perLevel, itemsAnswered: responses.length };
}
