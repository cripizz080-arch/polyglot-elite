import { z } from "zod";
import { changePassword, passwordSchema } from "@/server/services/auth";
import { authed } from "@/server/http/handler";
import { startSession } from "@/server/auth/session";

export const POST = authed(z.object({ current: z.string().min(1).max(200), next: passwordSchema }), async ({ db, user, body }) => {
  await changePassword(db, user.id, body.current, body.next);
  await startSession(user.id);
});
