import { z } from "zod";
import { listSpeakingTasks } from "@/server/services/speaking";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — speaking tasks of a course with the learner's results. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => listSpeakingTasks(db, user, body.lang));
