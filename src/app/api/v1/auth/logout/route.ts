import { endSession } from "@/server/auth/session";
import { empty, open } from "@/server/http/handler";

export const POST = open(empty, async () => {
  await endSession();
});
