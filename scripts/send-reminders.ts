/** Sends due study reminders (see src/server/services/reminders.ts). Use --dry-run to only list them. */
import { getDb, closeDb } from "@/server/db";
import { dueReminders } from "@/server/services/reminders";
import { sendEmail } from "@/server/email";
import { loadEnv } from "./env";

loadEnv();
const dry = process.argv.includes("--dry-run");
const due = await dueReminders(getDb());
const base = process.env.APP_URL ?? "http://localhost:3000";
let sent = 0;
for (const r of due) {
  if (dry) {
    console.log(`[dry-run] ${r.email}`);
    continue;
  }
  try {
    await sendEmail({
      to: r.email,
      subject: "Polyglot — il tuo momento di studio",
      text: `Ciao ${r.name},\n\noggi non hai ancora studiato${r.language ? ` ${r.language.toLowerCase()}` : ""}. Bastano pochi minuti: i ripassi in scadenza e la prossima lezione ti aspettano.\n\n${base}/overview\n\nPuoi disattivare i promemoria dalle impostazioni.`,
    });
    sent++;
  } catch (e) {
    console.error(`[reminders] ${r.email}:`, e);
  }
}
console.log(`${due.length} reminders due, ${dry ? 0 : sent} sent.`);
await closeDb();
