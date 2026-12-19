import { startSpeakingSession } from "@/server/services/speaking";
import { authed, empty } from "@/server/http/handler";

/** POST — starts a session on the task (or resumes the active one). */
export const POST = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => startSpeakingSession(db, user, decodeURIComponent(params.id)));
