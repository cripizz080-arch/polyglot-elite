import { finishSpeakingSession } from "@/server/services/speaking";
import { authed, empty } from "@/server/http/handler";

/** POST — closes the session: evaluation report and update of the learner model. */
export const POST = authed<typeof empty, { sid: string }>(empty, async ({ db, user, params }) => finishSpeakingSession(db, user, params.sid));
