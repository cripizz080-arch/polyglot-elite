import { z } from "zod";
import { submitSection } from "@/server/services/exam";
import { authed, HttpError } from "@/server/http/handler";

const section = z.enum(["reading", "listening", "writing", "speaking"]);
const body = z.object({
  answers: z.record(z.string().max(80), z.unknown()).optional(),
  text: z.string().max(6000).optional(),
});

/** POST {answers?|text?} — submits a section; past the deadline only what was saved in time counts. */
export const POST = authed<typeof body, { eid: string; section: string }>(body, async ({ db, user, params, body }) => {
  const s = section.safeParse(params.section);
  if (!s.success) throw new HttpError(404, "not_found", "Sezione non trovata.");
  return submitSection(db, user, params.eid, s.data, body);
});
