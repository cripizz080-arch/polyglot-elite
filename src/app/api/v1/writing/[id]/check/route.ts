import { checkWriting, writingTextSchema } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

/** POST {text} — checks the draft: where the problems are and a hint for each, never the fix. */
export const POST = authed<typeof writingTextSchema, { id: string }>(writingTextSchema, async ({ db, user, body, params }) => checkWriting(db, user, decodeURIComponent(params.id), body.text));
