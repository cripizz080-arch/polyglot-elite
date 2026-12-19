import { z } from "zod";
import { checkAnswer } from "@/server/services/learning";
import { authed } from "@/server/http/handler";

const schema = z.object({ exerciseId: z.string().max(200), answer: z.unknown(), responseMs: z.number().int().min(0).max(3_600_000).optional() });

export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) =>
  checkAnswer(db, user, { attemptId: z.string().uuid().parse(params.id), ...body }),
);
