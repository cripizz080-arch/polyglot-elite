import { z } from "zod";
import { answerPlacement } from "@/server/services/placement";
import { authed } from "@/server/http/handler";

const schema = z.object({ sessionId: z.string().uuid(), itemId: z.string().max(120), answer: z.unknown(), responseMs: z.number().int().min(0).max(3_600_000).optional() });
export const POST = authed(schema, async ({ db, user, body }) => answerPlacement(db, user, body));
