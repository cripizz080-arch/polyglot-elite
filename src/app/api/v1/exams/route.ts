import { z } from "zod";
import { examOverview, startExam } from "@/server/services/exam";
import { authed } from "@/server/http/handler";

const lang = z.string().regex(/^[a-z]{2,3}$/);

/** GET ?lang=xx — levels that can be examined, the active exam and the exam history. */
export const GET = authed(z.object({ lang }), async ({ db, user, body }) => examOverview(db, user, body.lang));

/** POST {lang, level} — starts a mock exam (one active exam per language). */
export const POST = authed(z.object({ lang, level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]) }), async ({ db, user, body }) => startExam(db, user, body.lang, body.level));
