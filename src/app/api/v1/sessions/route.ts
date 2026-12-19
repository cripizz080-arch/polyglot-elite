import { z } from "zod";
import { startLesson, startWeakPointsSession } from "@/server/services/learning";
import { authed, HttpError } from "@/server/http/handler";

const schema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("lesson"), lessonId: z.string().max(160) }),
  z.object({ mode: z.literal("weak_points"), languageCode: z.string().min(2).max(3) }),
]);

export const POST = authed(schema, async ({ db, user, body }) => {
  if (body.mode === "lesson") return startLesson(db, user, body.lessonId);
  const session = await startWeakPointsSession(db, user, body.languageCode);
  if (!session) throw new HttpError(404, "nothing_to_practice", "Non ci sono ancora punti deboli da ripassare: continua con le lezioni.");
  return session;
});
