/**
 * Daily study reminders by email. Run `npm run reminders:send` every 15 minutes
 * (cron, systemd timer or a platform scheduler): each run emails the learners whose
 * chosen reminder time fell in the last 15 minutes of their own time zone and who
 * have not studied yet today.
 */
import { and, eq } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { localDay } from "./learner-model";

export const REMINDER_WINDOW_MINUTES = 15;

/** Minutes since local midnight in the given time zone. */
function localMinutes(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")!.value);
  const m = Number(parts.find((p) => p.type === "minute")!.value);
  return h * 60 + m;
}

/** True when `time` (HH:MM, local) is within the last `window` minutes before `now`. */
export function isReminderDue(now: Date, timezone: string, time: string, window = REMINDER_WINDOW_MINUTES): boolean {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const target = h * 60 + m;
  const diff = (localMinutes(now, timezone) - target + 1440) % 1440;
  return diff < window;
}

export async function dueReminders(db: DB, now = new Date()) {
  const users = await db.select().from(s.users).where(eq(s.users.reminderEnabled, true));
  const out: { email: string; name: string; language: string | null }[] = [];
  for (const u of users) {
    if (!isReminderDue(now, u.timezone, u.reminderTime)) continue;
    const studied = await db.query.dailyActivity.findFirst({ where: and(eq(s.dailyActivity.userId, u.id), eq(s.dailyActivity.day, localDay(u.timezone, now))) });
    if (studied && (studied.xp > 0 || studied.reviews > 0)) continue;
    let language: string | null = null;
    if (u.activeLanguage) language = (await db.query.languages.findFirst({ where: eq(s.languages.code, u.activeLanguage) }))?.name.it ?? null;
    out.push({ email: u.email, name: u.displayName, language });
  }
  return out;
}
