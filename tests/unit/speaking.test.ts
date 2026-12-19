import { describe, expect, it } from "vitest";
import { speakingScore, turnCount } from "@/server/services/speaking";
import type { SpeakingReport } from "@/server/db/schema";

const crit = (score: number | null) => ({ score, comment: null, source: score === null ? null : ("measured" as const) });
const all = (v: number | null): SpeakingReport["criteria"] => ({ grammar: crit(v), vocabulary: crit(v), fluency: crit(v), coherence: crit(v), pronunciation: crit(v), appropriateness: crit(v) });

describe("speaking score", () => {
  it("is the weighted mean of the assessed criteria only", () => {
    expect(speakingScore(all(0.5))).toBe(0.5);
    // Coherence and appropriateness not assessed: the other weights are renormalised.
    const c = { ...all(null), grammar: crit(1), vocabulary: crit(0), fluency: crit(1), pronunciation: crit(0) };
    // (0.2·1 + 0.2·0 + 0.2·1 + 0.15·0) / 0.75
    expect(speakingScore(c)).toBeCloseTo(0.4 / 0.75, 2);
  });

  it("is null when nothing was assessed", () => {
    expect(speakingScore(all(null))).toBeNull();
  });
});

describe("turn count", () => {
  it("is one per question, one for monologues and readings", () => {
    expect(turnCount({ kind: "answer", questions: [{ text: "a", translation: { it: "a" } }, { text: "b", translation: { it: "b" } }] })).toBe(2);
    expect(turnCount({ kind: "monologue", questions: [] })).toBe(1);
    expect(turnCount({ kind: "read_aloud", questions: [] })).toBe(1);
  });
});
