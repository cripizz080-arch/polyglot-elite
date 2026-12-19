import { z } from "zod";
import { completeSession } from "@/server/services/learning";
import { authed, empty } from "@/server/http/handler";

export const POST = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => completeSession(db, user, z.string().uuid().parse(params.id)));
