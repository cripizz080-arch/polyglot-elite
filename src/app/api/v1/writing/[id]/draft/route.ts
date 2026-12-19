import { saveWritingDraft, writingTextSchema } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

/** PUT {text} — autosave of the draft (no check). */
export const PUT = authed<typeof writingTextSchema, { id: string }>(writingTextSchema, async ({ db, user, body, params }) => saveWritingDraft(db, user, decodeURIComponent(params.id), body.text));
