import { createConversation, createConversationSchema } from "@/server/services/tutor";
import { authed } from "@/server/http/handler";

export const POST = authed(createConversationSchema, async ({ db, user, body }) => ({ conversation: await createConversation(db, user, body) }));
