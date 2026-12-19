import { z } from "zod";
import { getDueCards, submitReview } from "@/server/services/srs";
import { authed } from "@/server/http/handler";

export const GET = authed(z.object({ lang: z.string().min(2).max(3) }), async ({ db, user, body }) => ({ cards: await getDueCards(db, user, body.lang) }));

const submit = z.object({
  cardId: z.string().uuid(),
  mode: z.enum(["recognition", "production"]),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  answer: z.string().max(200).optional(),
  responseMs: z.number().int().min(0).max(3_600_000).optional(),
});
export const POST = authed(submit, async ({ db, user, body }) => submitReview(db, user, body));
