import { z } from "zod";
import { openSection } from "@/server/services/exam";
import { authed, empty, HttpError } from "@/server/http/handler";

const section = z.enum(["reading", "listening", "writing", "speaking"]);

/** POST — opens a section (its clock starts the first time) and returns its content. */
export const POST = authed<typeof empty, { eid: string; section: string }>(empty, async ({ db, user, params }) => {
  const s = section.safeParse(params.section);
  if (!s.success) throw new HttpError(404, "not_found", "Sezione non trovata.");
  return openSection(db, user, params.eid, s.data);
});
