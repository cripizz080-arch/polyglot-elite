import { z } from "zod";
import { listListenings } from "@/server/services/listening";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — listenings of a course, with the learner's results, level fit and the suggested next one. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => listListenings(db, user, body.lang));
