import { z } from "zod";
import { profileSchema, updateProfile } from "@/server/services/profile";
import { deleteAccount } from "@/server/services/account";
import { endSession } from "@/server/auth/session";
import { authed, empty } from "@/server/http/handler";

export const GET = authed(empty, async ({ user }) => ({
  user: {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    nativeLanguage: user.nativeLanguage,
    dailyGoalXp: user.dailyGoalXp,
    pace: user.pace,
    timezone: user.timezone,
    reminderEnabled: user.reminderEnabled,
    reminderTime: user.reminderTime,
    activeLanguage: user.activeLanguage,
  },
}));

export const PATCH = authed(profileSchema, async ({ db, user, body }) => {
  await updateProfile(db, user.id, body);
});

/** GDPR art. 17 — account deletion (password confirmation required). */
export const DELETE = authed(z.object({ password: z.string().min(1, "Conferma con la password").max(200) }), async ({ db, user, body }) => {
  await deleteAccount(db, user.id, body.password);
  await endSession();
});
