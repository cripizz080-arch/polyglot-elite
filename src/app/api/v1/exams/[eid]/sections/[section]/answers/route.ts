import { z } from "zod";
import { saveExamAnswers } from "@/server/services/exam";
import { authed, HttpError } from "@/server/http/handler";

const body = z.object({ answers: z.record(z.string().max(80), z.unknown()) });

/** PUT {answers} — autosave of reading / listening answers, refused after the deadline. */
export const PUT = authed<typeof body, { eid: string; section: string }>(body, async ({ db, user, params, body }) => {
  if (params.section !== "reading" && params.section !== "listening") throw new HttpError(404, "not_found", "Sezione non trovata.");
  return saveExamAnswers(db, user, params.eid, params.section, body.answers);
});
