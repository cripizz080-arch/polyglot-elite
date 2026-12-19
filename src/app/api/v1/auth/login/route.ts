import { z } from "zod";
import { verifyCredentials } from "@/server/services/auth";
import { startSession } from "@/server/auth/session";
import { open } from "@/server/http/handler";

const schema = z.object({ email: z.string().min(1, "Inserisci l'email").max(254), password: z.string().min(1, "Inserisci la password").max(200) });

export const POST = open(schema, async ({ db, body }) => {
  const user = await verifyCredentials(db, body.email, body.password);
  await startSession(user.id);
  return { user: { id: user.id, displayName: user.displayName, activeLanguage: user.activeLanguage } };
});
