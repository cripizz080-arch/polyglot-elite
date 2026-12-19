import { z } from "zod";
import { saveExamWriting } from "@/server/services/exam";
import { authed } from "@/server/http/handler";

const body = z.object({ text: z.string().max(6000) });

/** PUT {text} — autosave of the exam essay (no checks during the exam). */
export const PUT = authed<typeof body, { eid: string }>(body, async ({ db, user, params, body }) => saveExamWriting(db, user, params.eid, body.text));
