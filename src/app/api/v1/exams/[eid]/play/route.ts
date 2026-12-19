import { recordExamPlay } from "@/server/services/exam";
import { authed, empty } from "@/server/http/handler";

/** POST — one play of the listening recording (at most two per exam). */
export const POST = authed<typeof empty, { eid: string }>(empty, async ({ db, user, params }) => recordExamPlay(db, user, params.eid));
