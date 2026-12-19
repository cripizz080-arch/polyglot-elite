/**
 * Transactional email. Uses Resend (https://resend.com) when RESEND_API_KEY is set;
 * otherwise, in development, the message is written to the server log so flows like
 * password reset remain testable. In production without a provider nothing is sent
 * and a warning is logged.
 */
import "server-only";

export async function sendEmail(msg: { to: string; subject: string; text: string }): Promise<"sent" | "logged" | "skipped"> {
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Polyglot <onboarding@resend.dev>", to: [msg.to], subject: msg.subject, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Email provider error ${res.status}`);
    return "sent";
  }
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[email:dev] To: ${msg.to}\nSubject: ${msg.subject}\n\n${msg.text}\n`);
    return "logged";
  }
  console.warn("[email] RESEND_API_KEY not set: email not sent");
  return "skipped";
}
