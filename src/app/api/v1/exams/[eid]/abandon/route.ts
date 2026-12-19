import { abandonExam } from "@/server/services/exam";
import { authed, empty } from "@/server/http/handler";

/** POST — abandons the exam (it is kept, without a result). */
export const POST = authed<typeof empty, { eid: string }>(empty, async ({ db, user, params }) => abandonExam(db, user, params.eid));
