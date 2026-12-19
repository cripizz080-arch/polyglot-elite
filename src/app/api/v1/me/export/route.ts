import { exportUserData } from "@/server/services/account";
import { authed, empty } from "@/server/http/handler";

/** GDPR art. 20 — download of all personal data in a machine-readable format. */
export const GET = authed(empty, async ({ db, user }) => {
  const data = await exportUserData(db, user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="polyglot-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
