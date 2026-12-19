import { getListening } from "@/server/services/listening";
import { authed, empty } from "@/server/http/handler";

/** GET — a listening: audio, speakers, key words and tasks. The transcript is not included. */
export const GET = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => getListening(db, user, decodeURIComponent(params.id)));
