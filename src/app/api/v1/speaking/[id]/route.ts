import { getSpeakingTask } from "@/server/services/speaking";
import { authed, empty } from "@/server/http/handler";

/** GET — the task, its audio, the active session and past results. */
export const GET = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => getSpeakingTask(db, user, decodeURIComponent(params.id)));
