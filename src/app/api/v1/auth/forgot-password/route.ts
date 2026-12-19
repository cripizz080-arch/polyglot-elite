import { z } from "zod";
import { createPasswordReset, emailSchema } from "@/server/services/auth";
import { sendEmail } from "@/server/email";
import { open } from "@/server/http/handler";

export const POST = open(z.object({ email: emailSchema }), async ({ db, body, req }) => {
  const reset = await createPasswordReset(db, body.email);
  if (reset) {
    const base = process.env.APP_URL ?? new URL(req.url).origin;
    const link = `${base}/reset-password?token=${encodeURIComponent(reset.token)}`;
    await sendEmail({
      to: body.email,
      subject: "Polyglot — reimposta la password",
      text: `Hai chiesto di reimpostare la password.\n\nApri questo link entro 30 minuti:\n${link}\n\nSe non sei stato tu, ignora questa email.`,
    });
  }
  // Same answer whether or not the account exists (no user enumeration).
  return { ok: true };
});
