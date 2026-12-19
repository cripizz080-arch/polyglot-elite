import { z } from "zod";
import { sendTutorMessage } from "@/server/services/tutor";
import { authed } from "@/server/http/handler";

const schema = z.object({ text: z.string().min(1, "Scrivi un messaggio").max(2000) });

export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) =>
  sendTutorMessage(db, user, z.string().uuid().parse(params.id), body.text),
);
