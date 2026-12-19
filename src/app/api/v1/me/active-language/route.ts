import { z } from "zod";
import { getEnrollment } from "@/server/services/learning";
import { setActiveLanguage } from "@/server/services/profile";
import { authed, HttpError } from "@/server/http/handler";

export const POST = authed(z.object({ languageCode: z.string().min(2).max(3) }), async ({ db, user, body }) => {
  if (!(await getEnrollment(db, user.id, body.languageCode))) throw new HttpError(403, "not_enrolled", "Non sei iscritto a questo corso.");
  await setActiveLanguage(db, user.id, body.languageCode);
});
