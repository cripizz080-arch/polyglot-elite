import { describe, expect, it } from "vitest";
import { classify } from "@/server/services/knowledge";

const base = { mastery: null, attempts: 0, days: 0, spanDays: 0, lessonOpened: false };

describe("knowledge map classification", () => {
  it("separates untouched from introduced topics", () => {
    expect(classify(base)).toBe("not_started");
    expect(classify({ ...base, lessonOpened: true })).toBe("introduced");
    expect(classify({ ...base, attempts: 2, mastery: 1, days: 1 })).toBe("introduced");
  });
  it("needs real evidence, not just good scores, to call a topic acquired", () => {
    expect(classify({ ...base, attempts: 4, mastery: 0.4, days: 1 })).toBe("acquiring");
    // perfect scores but all on one day: still consolidating
    expect(classify({ ...base, attempts: 12, mastery: 0.95, days: 1 })).toBe("consolidating");
    expect(classify({ ...base, attempts: 6, mastery: 0.85, days: 2 })).toBe("acquired");
  });
  it("reserves advanced mastery for stable retrieval over at least a week", () => {
    expect(classify({ ...base, attempts: 15, mastery: 0.95, days: 3, spanDays: 3 })).toBe("acquired");
    expect(classify({ ...base, attempts: 15, mastery: 0.95, days: 3, spanDays: 8 })).toBe("advanced");
  });
});
