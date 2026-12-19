import { submitWriting, writingTextSchema } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

/** POST {text} — final submission: scores, remaining errors with corrections, model answer. */
export const POST = authed<typeof writingTextSchema, { id: string }>(writingTextSchema, async ({ db, user, body, params }) => submitWriting(db, user, decodeURIComponent(params.id), body.text));
