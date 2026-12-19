import { describe, expect, it } from "vitest";
import { recommendNext, type RecommendInput } from "@/server/services/recommend";

const base: RecommendInput = { languageCode: "es", placementStatus: "completed", due: 0, weak: [], errors: [], skills: {}, next: null, todayXp: 0, dailyGoal: 30 };

describe("study recommendations", () => {
  it("puts due reviews before new lessons and explains why", () => {
    const r = recommendNext({ ...base, due: 7, next: { id: "es.x", title: "Ser", status: "available" } });
    expect(r.map((x) => x.kind)).toEqual(["review", "lesson"]);
    expect(r[0]!.reason).toMatch(/FSRS/);
  });
  it("flags a skill imbalance only with enough evidence", () => {
    const skills = { grammar: { score: 0.9, evidence: 10 }, vocabulary: { score: 0.85, evidence: 10 }, listening: { score: 0.4, evidence: 10 } };
    expect(recommendNext({ ...base, skills }).some((x) => x.kind === "balance")).toBe(true);
    const thin = { ...skills, listening: { score: 0.4, evidence: 2 } };
    expect(recommendNext({ ...base, skills: thin }).some((x) => x.kind === "balance")).toBe(false);
  });
  it("suggests the placement test while it is pending", () => {
    expect(recommendNext({ ...base, placementStatus: "pending" })[0]!.kind).toBe("placement");
  });
});

describe("reading suggestion", () => {
  it("suggests an unread text at the learner's level and links to it", () => {
    const r = recommendNext({ ...base, reading: { id: "es.r.teletrabajo", title: "Teletrabajo", cefr: "B1" } });
    const rec = r.find((x) => x.kind === "reading")!;
    expect(rec.href).toBe("/reading/es.r.teletrabajo");
    expect(rec.reason).toContain("B1");
  });
  it("sends a weak reading skill to the Reading Studio", () => {
    const skills = { reading: { score: 0.3, evidence: 10 }, grammar: { score: 0.8, evidence: 10 }, vocabulary: { score: 0.7, evidence: 10 } };
    expect(recommendNext({ ...base, skills }).find((x) => x.kind === "balance")?.href).toBe("/reading");
  });
});
