import { z } from "zod";
import { passwordSchema, resetPassword } from "@/server/services/auth";
import { open } from "@/server/http/handler";

export const POST = open(z.object({ token: z.string().min(10).max(200), password: passwordSchema }), async ({ db, body }) => {
  await resetPassword(db, body.token, body.password);
});
