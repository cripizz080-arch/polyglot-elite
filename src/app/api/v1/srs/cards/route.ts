import { z } from "zod";
import { saveWordForReview } from "@/server/services/reading";
import { authed } from "@/server/http/handler";

/** POST — adds a word to the learner's spaced repetition (idempotent). */
export const POST = authed(z.object({ vocabId: z.string().min(1).max(200) }), async ({ db, user, body }) => saveWordForReview(db, user, body.vocabId));
