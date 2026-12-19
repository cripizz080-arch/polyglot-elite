import { z } from "zod";
import { listeningAnalysis } from "@/server/services/listening";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — first-answer results by kind of listening task, dictation errors and the weakest skill. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => listeningAnalysis(db, user, body.lang));
