import { getWritingTask } from "@/server/services/writing";
import { authed, empty } from "@/server/http/handler";

/** GET — a writing task (without the model answer until the first submission), the current draft and past submissions. */
export const GET = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => getWritingTask(db, user, decodeURIComponent(params.id)));
