import { z } from "zod";
import { listReadings } from "@/server/services/reading";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — graded texts of a course, with the learner's results and level fit. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => listReadings(db, user, body.lang));
