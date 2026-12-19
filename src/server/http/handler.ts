/**
 * Shared plumbing for API route handlers: authentication, same-origin check for
 * state-changing requests (CSRF defence in addition to SameSite cookies), zod
 * validation and mapping of domain errors to HTTP status codes.
 */
import "server-only";
import { z } from "zod";
import { getDb, type DB } from "@/server/db";
import { getCurrentUser, type CurrentUser } from "@/server/auth/session";
import { AuthError } from "@/server/services/auth";
import { LearningError } from "@/server/services/learning";
import { AiError } from "@/server/ai";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) return json(err.status, { error: { code: err.code, message: err.message } });
  if (err instanceof z.ZodError) {
    const first = err.issues[0];
    return json(400, { error: { code: "validation", message: first?.message ?? "Dati non validi.", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } });
  }
  if (err instanceof AuthError) {
    const status = err.code === "locked" ? 429 : err.code === "email_taken" ? 409 : err.code === "weak_password" ? 400 : 401;
    return json(status, { error: { code: err.code, message: err.message } });
  }
  if (err instanceof LearningError) {
    const status = { not_found: 404, forbidden: 403, locked: 403, invalid: 400 }[err.code] ?? 400;
    return json(status, { error: { code: err.code, message: err.message } });
  }
  if (err instanceof AiError) {
    const status = err.code === "not_configured" ? 503 : err.code === "refused" ? 422 : err.code === "rate_limited" ? 429 : 502;
    return json(status, { error: { code: `ai_${err.code}`, message: err.message } });
  }
  console.error("[api] unexpected error", err);
  return json(500, { error: { code: "internal", message: "Si è verificato un errore imprevisto. Riprova." } });
}

/** Rejects cross-site state-changing requests (Origin must match Host). */
function assertSameOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) throw new HttpError(403, "bad_origin", "Richiesta non consentita.");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, "bad_origin", "Richiesta non consentita.");
  }
  if (originHost !== host) throw new HttpError(403, "bad_origin", "Richiesta non consentita.");
}

async function readJson(req: Request): Promise<unknown> {
  if (req.method === "GET" || req.method === "HEAD") return Object.fromEntries(new URL(req.url).searchParams);
  const text = await req.text();
  if (text.length > 64_000) throw new HttpError(413, "too_large", "Richiesta troppo grande.");
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "bad_json", "JSON non valido.");
  }
}

type Ctx<S extends z.ZodType, P> = { db: DB; body: z.output<S>; params: P; req: Request };

/** Route for signed-in users. */
export function authed<S extends z.ZodType, P = Record<string, string>>(
  schema: S,
  fn: (ctx: Ctx<S, P> & { user: CurrentUser }) => Promise<unknown>,
) {
  return async (req: Request, route: { params: Promise<P> }) => {
    try {
      assertSameOrigin(req);
      const user = await getCurrentUser();
      if (!user) throw new HttpError(401, "unauthenticated", "Accedi per continuare.");
      const body = schema.parse(await readJson(req));
      const result = await fn({ db: getDb(), body, params: await route.params, req, user });
      return result instanceof Response ? result : json(200, result ?? { ok: true });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Route that does not require a session (login, register…). */
export function open<S extends z.ZodType, P = Record<string, string>>(schema: S, fn: (ctx: Ctx<S, P>) => Promise<unknown>) {
  return async (req: Request, route: { params: Promise<P> }) => {
    try {
      assertSameOrigin(req);
      const body = schema.parse(await readJson(req));
      const result = await fn({ db: getDb(), body, params: await route.params, req });
      return result instanceof Response ? result : json(200, result ?? { ok: true });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export const empty = z.object({}).passthrough();

/**
 * Route for signed-in users whose body is not JSON (audio uploads): the handler reads the
 * request itself. Same authentication and same-origin check as `authed`.
 */
export function authedRaw<P = Record<string, string>>(fn: (ctx: { db: DB; params: P; req: Request; user: CurrentUser }) => Promise<unknown>) {
  return async (req: Request, route: { params: Promise<P> }) => {
    try {
      assertSameOrigin(req);
      const user = await getCurrentUser();
      if (!user) throw new HttpError(401, "unauthenticated", "Accedi per continuare.");
      const result = await fn({ db: getDb(), params: await route.params, req, user });
      return result instanceof Response ? result : json(200, result ?? { ok: true });
    } catch (err) {
      return errorResponse(err);
    }
  };
}
