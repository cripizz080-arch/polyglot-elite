import { revealTranscript } from "@/server/services/listening";
import { authed, empty } from "@/server/http/handler";

/** POST — reveals subtitles and transcript (recorded: later answers no longer count as unaided). */
export const POST = authed<typeof empty, { id: string }>(empty, async ({ db, user, params }) => revealTranscript(db, user, decodeURIComponent(params.id)));
