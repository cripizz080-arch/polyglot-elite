import { z } from "zod";
import { getKnowledgeMap } from "@/server/services/knowledge";
import { authed } from "@/server/http/handler";

export const GET = authed(z.object({ lang: z.string().min(2).max(3) }), async ({ db, user, body }) => getKnowledgeMap(db, user.id, body.lang));
