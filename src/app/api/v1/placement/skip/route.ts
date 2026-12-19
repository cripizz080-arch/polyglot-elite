import { z } from "zod";
import { skipPlacement } from "@/server/services/placement";
import { authed } from "@/server/http/handler";

export const POST = authed(z.object({ languageCode: z.string().min(2).max(3) }), async ({ db, user, body }) => {
  await skipPlacement(db, user, body.languageCode);
});
