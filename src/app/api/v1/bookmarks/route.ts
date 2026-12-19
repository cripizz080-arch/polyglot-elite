import { z } from "zod";
import { toggleBookmark } from "@/server/services/dashboard";
import { authed } from "@/server/http/handler";

export const POST = authed(z.object({ kind: z.enum(["lesson", "vocab"]), refId: z.string().max(200) }), async ({ db, user, body }) => ({
  bookmarked: await toggleBookmark(db, user.id, body.kind, body.refId),
}));
