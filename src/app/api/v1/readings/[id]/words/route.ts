import { z } from "zod";
import { savePersonalWord } from "@/server/services/reading";
import { authed } from "@/server/http/handler";

const schema = z.object({
  /** Paragraph index, or -1 for the title. */
  paragraph: z.number().int().min(-1).max(500),
  /** Offset of the word in that paragraph. */
  start: z.number().int().min(0).max(100_000),
  /** The meaning the learner gives the word in this context. */
  meaning: z.string().trim().min(1).max(160),
});

/** POST — saves a word met in the text, with its meaning in context, and adds it to review. */
export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) =>
  savePersonalWord(db, user, { readingId: decodeURIComponent(params.id), ...body }),
);
