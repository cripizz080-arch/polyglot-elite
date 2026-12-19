import { registerSchema, registerUser } from "@/server/services/auth";
import { startSession } from "@/server/auth/session";
import { open } from "@/server/http/handler";

export const POST = open(registerSchema, async ({ db, body }) => {
  const user = await registerUser(db, body);
  await startSession(user.id);
  return { user: { id: user.id, displayName: user.displayName } };
});
