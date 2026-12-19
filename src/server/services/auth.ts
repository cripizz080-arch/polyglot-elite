/**
 * Authentication service: scrypt password hashing, opaque session tokens (only their
 * SHA-256 is stored), password reset tokens, and brute-force throttling.
 * Framework-agnostic: cookie handling lives in `src/server/auth/session.ts`.
 */
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import type { DB } from "@/server/db";
import { users, sessions, passwordResetTokens, authThrottle } from "@/server/db/schema";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: { N: number; r: number; p: number }) => Promise<Buffer>;
const SCRYPT = { N: 16384, r: 8, p: 1 };
export const SESSION_DAYS = 30;
const RESET_MINUTES = 30;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

export class AuthError extends Error {
  constructor(
    public code: "invalid_credentials" | "email_taken" | "locked" | "invalid_token" | "weak_password",
    message: string,
  ) {
    super(message);
  }
}

export const emailSchema = z.string().trim().toLowerCase().email("Email non valida").max(254);
export const passwordSchema = z
  .string()
  .min(10, "La password deve avere almeno 10 caratteri")
  .max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), "La password deve contenere lettere e numeri");
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1, "Inserisci il tuo nome").max(60),
});

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, saltB64, keyB64] = stored.split("$");
  if (alg !== "scrypt" || !n || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length, { ...SCRYPT, N: Number(n) });
  return timingSafeEqual(key, expected);
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

export async function registerUser(db: DB, input: z.input<typeof registerSchema>) {
  const data = registerSchema.parse(input);
  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email) });
  if (existing) throw new AuthError("email_taken", "Esiste già un account con questa email.");
  const [user] = await db
    .insert(users)
    .values({ email: data.email, displayName: data.displayName, passwordHash: await hashPassword(data.password) })
    .returning();
  return user!;
}

async function checkThrottle(db: DB, key: string) {
  const row = await db.query.authThrottle.findFirst({ where: eq(authThrottle.key, key) });
  if (row?.lockedUntil && row.lockedUntil > new Date()) {
    const mins = Math.ceil((row.lockedUntil.getTime() - Date.now()) / 60000);
    throw new AuthError("locked", `Troppi tentativi falliti. Riprova tra ${mins} minuti.`);
  }
}

async function recordFailure(db: DB, key: string) {
  const row = await db.query.authThrottle.findFirst({ where: eq(authThrottle.key, key) });
  const failures = (row?.failures ?? 0) + 1;
  const lockedUntil = failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60000) : null;
  await db
    .insert(authThrottle)
    .values({ key, failures: lockedUntil ? 0 : failures, lockedUntil })
    .onConflictDoUpdate({ target: authThrottle.key, set: { failures: lockedUntil ? 0 : failures, lockedUntil, updatedAt: new Date() } });
}

export async function verifyCredentials(db: DB, emailRaw: string, password: string) {
  const email = emailSchema.safeParse(emailRaw);
  const key = `login:${email.success ? email.data : emailRaw}`;
  await checkThrottle(db, key);
  const user = email.success ? await db.query.users.findFirst({ where: eq(users.email, email.data) }) : undefined;
  // Always run a hash comparison to keep timing similar for unknown emails.
  const ok = user ? await verifyPassword(password, user.passwordHash) : (await hashPassword(password), false);
  if (!user || !ok) {
    await recordFailure(db, key);
    throw new AuthError("invalid_credentials", "Email o password non corretti.");
  }
  await db.delete(authThrottle).where(eq(authThrottle.key, key));
  return user;
}

export async function createSession(db: DB, userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  // opportunistic cleanup
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  return { token, expiresAt };
}

export async function getUserBySessionToken(db: DB, token: string) {
  const row = await db
    .select({ user: users, session: sessions })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row[0]?.user ?? null;
}

export async function deleteSession(db: DB, token: string) {
  await db.delete(sessions).where(eq(sessions.id, sha256(token)));
}

/** Returns the raw reset token (to be e-mailed), or null if the email is unknown. */
export async function createPasswordReset(db: DB, emailRaw: string): Promise<{ token: string; userId: string } | null> {
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) return null;
  const user = await db.query.users.findFirst({ where: eq(users.email, email.data) });
  if (!user) return null;
  const token = newToken();
  await db.insert(passwordResetTokens).values({ id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + RESET_MINUTES * 60000) });
  return { token, userId: user.id };
}

export async function resetPassword(db: DB, token: string, newPassword: string) {
  const password = passwordSchema.parse(newPassword);
  const row = await db.query.passwordResetTokens.findFirst({
    where: and(eq(passwordResetTokens.id, sha256(token)), gt(passwordResetTokens.expiresAt, new Date()), isNull(passwordResetTokens.usedAt)),
  });
  if (!row) throw new AuthError("invalid_token", "Il link di recupero non è valido o è scaduto.");
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, row.userId));
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
    // Log out every device after a reset.
    await tx.delete(sessions).where(eq(sessions.userId, row.userId));
  });
}

export async function changePassword(db: DB, userId: string, current: string, next: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !(await verifyPassword(current, user.passwordHash))) throw new AuthError("invalid_credentials", "La password attuale non è corretta.");
  const password = passwordSchema.parse(next);
  const hash = await hashPassword(password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash: hash }).where(eq(users.id, userId));
    // Every existing session (other devices included) ends; the caller opens a fresh one.
    await tx.delete(sessions).where(eq(sessions.userId, userId));
  });
}
