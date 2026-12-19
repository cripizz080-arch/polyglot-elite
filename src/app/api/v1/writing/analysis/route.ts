import { z } from "zod";
import { writingAnalysis } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — the learner's writing errors by category and score trend. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => writingAnalysis(db, user, body.lang));
