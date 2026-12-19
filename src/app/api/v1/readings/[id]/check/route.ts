import { z } from "zod";
import { checkReadingAnswer } from "@/server/services/reading";
import { authed } from "@/server/http/handler";

const schema = z.object({ questionId: z.string().max(200), answer: z.unknown(), responseMs: z.number().int().min(0).max(3_600_000).optional() });

/** POST — grades one comprehension question. */
export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) =>
  checkReadingAnswer(db, user, { readingId: decodeURIComponent(params.id), ...body }),
);
