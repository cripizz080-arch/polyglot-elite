import { describe, expect, it } from "vitest";
import { estimateProfile, estimateSkill, type Evidence } from "@/server/engine/level-estimate";
import type { Cefr, Skill } from "@/server/db/schema";

const NOW = new Date("2026-06-30T12:00:00Z");
const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

/** n pieces of evidence spread over `days` different days. */
function series(skill: Skill, cefr: Cefr, scores: number[], opts: { weight?: number; days?: number; source?: Evidence["source"]; ago?: number } = {}): Evidence[] {
  const days = opts.days ?? 3;
  return scores.map((score, i) => ({ skill, cefr, score, weight: opts.weight ?? 1, source: opts.source ?? "reading", at: day((opts.ago ?? 0) + (i % days)) }));
}

describe("dynamic CEFR estimate", () => {
  it("without evidence falls back to the placement level, with low confidence", () => {
    const e = estimateSkill("reading", [], "A2", NOW);
    expect(e.level).toBe("A2");
    expect(e.fromPlacement).toBe(true);
    expect(e.confidence).toBe("low");
  });

  it("does not count activities: many weak results do not demonstrate a level", () => {
    const e = estimateSkill("reading", series("reading", "B1", Array(30).fill(0.55)), null, NOW);
    expect(e.level).toBeNull();
    expect(e.next?.missing.join(" ")).toMatch(/media di almeno 70%/);
  });

  it("good results on a single day are not stable enough", () => {
    const e = estimateSkill("reading", series("reading", "B1", [0.9, 0.9, 0.9, 0.9], { days: 1 }), null, NOW);
    expect(e.level).toBeNull();
    expect(e.next?.missing.join(" ")).toMatch(/giorni diversi/);
  });

  it("good, steady results on several days demonstrate the level", () => {
    const e = estimateSkill("reading", series("reading", "B1", [0.8, 0.9, 0.85, 0.8, 0.9, 0.85, 0.8]), "A1", NOW);
    expect(e.level).toBe("B1");
    expect(e.fromPlacement).toBe(false);
    expect(e.confidence).toBe("high");
    expect(e.next?.cefr).toBe("B2");
  });

  it("erratic results are not a demonstrated level", () => {
    const e = estimateSkill("reading", series("reading", "B1", [1, 0.2, 1, 1, 0.3, 1, 1, 1], { days: 4 }), null, NOW);
    expect(e.levels.find((l) => l.cefr === "B1")!.spread).toBeGreaterThan(0.3);
    expect(e.level).toBeNull();
  });

  it("a passed exam section demonstrates its level", () => {
    const e = estimateSkill("listening", [{ skill: "listening", cefr: "B2", score: 0.72, weight: 3, source: "exam", at: day(1) }], null, NOW);
    expect(e.level).toBe("B2");
    expect(e.reason).toMatch(/sezione d'esame/);
  });

  it("a passed exam does not hide clearly failing lab work at the same level", () => {
    const ev: Evidence[] = [{ skill: "listening", cefr: "B2", score: 0.65, weight: 3, source: "exam", at: day(1) }, ...series("listening", "B2", Array(12).fill(0.3), { weight: 0.25, source: "listening" })];
    expect(estimateSkill("listening", ev, null, NOW).level).toBeNull();
  });

  it("a clearly failed lower level caps the estimate and marks it unstable", () => {
    const ev = [...series("writing", "B2", [0.8, 0.85, 0.8, 0.9]), ...series("writing", "A2", [0.3, 0.4, 0.2])];
    const e = estimateSkill("writing", ev, null, NOW);
    expect(e.unstable).toBe(true);
    expect(e.level).toBe("A1");
    expect(e.confidence).toBe("low");
  });

  it("old evidence weighs less than recent evidence", () => {
    const old = estimateSkill("reading", series("reading", "B1", [0.9, 0.9, 0.9, 0.9], { ago: 365 }), null, NOW);
    const recent = estimateSkill("reading", series("reading", "B1", [0.9, 0.9, 0.9, 0.9]), null, NOW);
    expect(old.levels[0]!.weight).toBeLessThan(recent.levels[0]!.weight / 5);
    expect(old.level).toBeNull();
    expect(recent.level).toBe("B1");
  });

  it("the overall level is the one reached by three skills out of four, and names the weaker one", () => {
    const ev = [
      ...series("reading", "C1", [0.9, 0.9, 0.9, 0.9]),
      ...series("listening", "B1", [0.8, 0.8, 0.8, 0.8]),
      ...series("writing", "B1", [0.8, 0.8, 0.8, 0.8]),
      ...series("speaking", "A2", [0.8, 0.8, 0.8, 0.8]),
    ];
    const p = estimateProfile(ev, "A1", NOW);
    expect(p.measuredCore).toBe(4);
    expect(p.overall).toBe("B1");
    expect(p.reason).toMatch(/parlato \(A2\)/);
  });

  it("with fewer than three measured core skills the overall level stays the placement one", () => {
    const p = estimateProfile([...series("reading", "C1", [0.9, 0.9, 0.9, 0.9])], "A2", NOW);
    expect(p.overall).toBe("A2");
    expect(p.confidence).toBe("low");
    expect(p.reason).toMatch(/una competenza/);
  });
});
