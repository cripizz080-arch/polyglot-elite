import { describe, expect, it } from "vitest";
import { newCard, review, retrievability, nextInterval, ratingFromPerformance } from "@/server/engine/fsrs";

const DAY = 86_400_000;

describe("FSRS scheduler", () => {
  it("retrievability is 90% after S days", () => {
    expect(retrievability(10, 10)).toBeCloseTo(0.9, 5);
    expect(nextInterval(10)).toBe(10);
  });
  it("orders first intervals by rating", () => {
    const now = new Date("2026-01-01T10:00:00Z");
    const hard = review(newCard(now), 2, now);
    const good = review(newCard(now), 3, now);
    const easy = review(newCard(now), 4, now);
    expect(hard.card.state).toBe("learning");
    expect(good.scheduledDays).toBeGreaterThanOrEqual(1);
    expect(easy.scheduledDays).toBeGreaterThan(good.scheduledDays);
  });
  it("brings a failed card back in 10 minutes and counts lapses", () => {
    const now = new Date("2026-01-01T10:00:00Z");
    let c = review(newCard(now), 3, now).card;
    const later = new Date(c.due.getTime());
    const fail = review(c, 1, later);
    expect(fail.card.state).toBe("relearning");
    expect(fail.card.lapses).toBe(1);
    expect(fail.card.due.getTime() - later.getTime()).toBe(10 * 60_000);
    expect(fail.card.stability).toBeLessThan(c.stability);
    c = fail.card;
  });
  it("grows intervals with successful reviews", () => {
    let now = new Date("2026-01-01T10:00:00Z");
    let card = newCard(now);
    const intervals: number[] = [];
    for (let i = 0; i < 5; i++) {
      const r = review(card, 3, now);
      intervals.push(r.scheduledDays);
      card = r.card;
      now = new Date(card.due.getTime());
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]!).toBeGreaterThan(intervals[i - 1]!);
    expect(card.difficulty).toBeGreaterThanOrEqual(1);
    expect(card.difficulty).toBeLessThanOrEqual(10);
    expect(now.getTime() - new Date("2026-01-01T10:00:00Z").getTime()).toBeGreaterThan(30 * DAY);
  });
  it("maps typed answers to ratings", () => {
    expect(ratingFromPerformance("incorrect", 1000, 5)).toBe(1);
    expect(ratingFromPerformance("almost", 1000, 5)).toBe(2);
    expect(ratingFromPerformance("correct", 1000, 5)).toBe(4);
    expect(ratingFromPerformance("correct", 5000, 5)).toBe(3);
  });
});
