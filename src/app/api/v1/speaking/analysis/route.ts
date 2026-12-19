import { z } from "zod";
import { speakingAnalysis } from "@/server/services/speaking";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — averages per criterion, error categories and recent scores. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => speakingAnalysis(db, user, body.lang));
