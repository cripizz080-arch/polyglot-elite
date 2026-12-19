import { z } from "zod";
import { enroll, listEnrollments } from "@/server/services/learning";
import { authed, empty } from "@/server/http/handler";

export const GET = authed(empty, async ({ db, user }) => ({ enrollments: await listEnrollments(db, user.id) }));

export const POST = authed(z.object({ languageCode: z.string().min(2).max(3) }), async ({ db, user, body }) => ({
  enrollment: await enroll(db, user, body.languageCode),
}));
