import { describe, expect, it } from "vitest";
import { isReminderDue } from "@/server/services/reminders";

describe("reminder window", () => {
  const now = new Date("2026-03-10T18:05:00Z"); // 19:05 in Rome (CET), 14:05 in New York (EDT)
  it("fires in the 15 minutes after the chosen local time", () => {
    expect(isReminderDue(now, "Europe/Rome", "19:00")).toBe(true);
    expect(isReminderDue(now, "Europe/Rome", "18:45")).toBe(false);
    expect(isReminderDue(now, "Europe/Rome", "19:10")).toBe(false);
  });
  it("uses the learner's own time zone", () => {
    expect(isReminderDue(now, "America/New_York", "14:00")).toBe(true);
    expect(isReminderDue(now, "America/New_York", "19:00")).toBe(false);
  });
  it("handles the window across midnight", () => {
    expect(isReminderDue(new Date("2026-03-10T23:05:00Z"), "UTC", "23:55")).toBe(false);
    expect(isReminderDue(new Date("2026-03-11T00:05:00Z"), "UTC", "23:55")).toBe(true);
  });
});
