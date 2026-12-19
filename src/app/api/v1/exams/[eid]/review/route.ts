import { examReview } from "@/server/services/exam";
import { authed, empty } from "@/server/http/handler";

/** GET — review of a finished exam. */
export const GET = authed<typeof empty, { eid: string }>(empty, async ({ db, user, params }) => examReview(db, user, params.eid));
