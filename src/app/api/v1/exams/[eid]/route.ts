import { getExam } from "@/server/services/exam";
import { authed, empty } from "@/server/http/handler";

/** GET — the exam with the state and deadline of every section. */
export const GET = authed<typeof empty, { eid: string }>(empty, async ({ db, user, params }) => getExam(db, user, params.eid));
