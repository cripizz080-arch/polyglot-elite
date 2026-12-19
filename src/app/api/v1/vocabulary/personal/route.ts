import { z } from "zod";
import { saveCorrectionWord } from "@/server/services/personal-words";
import { authed } from "@/server/http/handler";

const schema = z.object({
  source: z.enum(["writing", "speaking"]),
  /** The writing submission or speaking session the correction comes from. */
  refId: z.string().uuid(),
  term: z.string().trim().min(1).max(80),
  /** The meaning the learner gives the word. */
  meaning: z.string().trim().min(1).max(160),
  example: z.string().trim().max(300).nullish(),
});

/** POST — saves a word from a correction of the learner's own text or speech and adds it to review. */
export const POST = authed(schema, async ({ db, user, body }) => saveCorrectionWord(db, user, body));
