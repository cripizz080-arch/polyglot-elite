import { z } from "zod";
import { startPlacement } from "@/server/services/placement";
import { authed } from "@/server/http/handler";

export const POST = authed(z.object({ languageCode: z.string().min(2).max(3) }), async ({ db, user, body }) => startPlacement(db, user, body.languageCode));
