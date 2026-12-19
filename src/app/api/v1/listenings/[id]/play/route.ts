import { z } from "zod";
import { recordPlay } from "@/server/services/listening";
import { authed } from "@/server/http/handler";

const schema = z.object({ rate: z.number().min(0.5).max(2) });

/** POST — records one play of the recording at the given playback rate. */
export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) => recordPlay(db, user, decodeURIComponent(params.id), body.rate));
