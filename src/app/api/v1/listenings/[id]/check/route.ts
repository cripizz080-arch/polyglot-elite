import { z } from "zod";
import { checkListeningAnswer } from "@/server/services/listening";
import { authed } from "@/server/http/handler";

const schema = z.object({ taskId: z.string().max(200), answer: z.unknown(), responseMs: z.number().int().min(0).max(3_600_000).optional() });

/** POST — grades one listening task. */
export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) =>
  checkListeningAnswer(db, user, { listeningId: decodeURIComponent(params.id), ...body }),
);
