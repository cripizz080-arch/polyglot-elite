import { getReading } from "@/server/services/reading";
import { authed, empty } from "@/server/http/handler";

/** GET — a text with glossary, notes and comprehension questions (solutions removed). */
export const GET = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => getReading(db, user, decodeURIComponent(params.id)));
