import { discardLastTurn } from "@/server/services/speaking";
import { authed, empty } from "@/server/http/handler";

/** POST — deletes the last recorded answer so it can be recorded again. */
export const POST = authed<typeof empty, { sid: string }>(empty, async ({ db, user, params }) => discardLastTurn(db, user, params.sid));
