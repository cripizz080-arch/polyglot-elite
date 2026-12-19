/** Learner profile & preferences. */
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { DB } from "@/server/db";
import { users } from "@/server/db/schema";

const timezones = new Set(Intl.supportedValuesOf("timeZone"));

export const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Inserisci il tuo nome").max(60).optional(),
  dailyGoalXp: z.number().int().min(10).max(500).optional(),
  pace: z.enum(["relaxed", "regular", "intensive"]).optional(),
  timezone: z.string().refine((tz) => timezones.has(tz), "Fuso orario non valido").optional(),
  reminderEnabled: z.boolean().optional(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Orario non valido").optional(),
  /** Consent to microphone use (GDPR): true records the moment it is given, false withdraws it. */
  voiceConsent: z.boolean().optional(),
});

export async function updateProfile(db: DB, userId: string, input: z.input<typeof profileSchema>) {
  const { voiceConsent, ...data } = profileSchema.parse(input);
  const set: Partial<typeof users.$inferInsert> = { ...data };
  if (voiceConsent !== undefined) set.voiceConsentAt = voiceConsent ? new Date() : null;
  if (Object.keys(set).length === 0) return;
  await db.update(users).set(set).where(eq(users.id, userId));
}

export async function setActiveLanguage(db: DB, userId: string, code: string) {
  await db.update(users).set({ activeLanguage: code }).where(eq(users.id, userId));
}
