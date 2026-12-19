import { z } from "zod";
import { listWritingTasks } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

/** GET ?lang=xx — writing tasks of a course with the learner's drafts and results. */
export const GET = authed(z.object({ lang: z.string().regex(/^[a-z]{2,3}$/) }), async ({ db, user, body }) => listWritingTasks(db, user, body.lang));
