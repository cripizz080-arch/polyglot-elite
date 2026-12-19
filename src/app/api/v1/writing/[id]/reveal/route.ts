import { z } from "zod";
import { revealWritingIssue } from "@/server/services/writing";
import { authed } from "@/server/http/handler";

const schema = z.object({ issueId: z.string().max(40) });

/** POST {issueId} — shows the correction of one problem (it then no longer counts as self-corrected). */
export const POST = authed<typeof schema, { id: string }>(schema, async ({ db, user, body, params }) => revealWritingIssue(db, user, decodeURIComponent(params.id), body.issueId));
