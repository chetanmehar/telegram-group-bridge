// Central error handling and auth guards for /api routes.
import { ZodError } from "zod";
import { AuthError, isOwnerId, verifySession, type SessionPayload } from "./telegram-auth";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) { super(message); }
}

type Ctx = { request: Request; params: Record<string, string> };

export function api(fn: (ctx: Ctx) => Promise<unknown>) {
  return async (ctx: { request: Request; params?: unknown }) => {
    try {
      const out = await fn({ request: ctx.request, params: (ctx.params ?? {}) as Record<string, string> });
      if (out instanceof Response) return out;
      return Response.json({ ok: true, data: out }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown): Response {
  const h = { "cache-control": "no-store" };
  if (e instanceof HttpError) return Response.json({ ok: false, error: e.message, details: e.details }, { status: e.status, headers: h });
  if (e instanceof ZodError) return Response.json({ ok: false, error: "Invalid input", details: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400, headers: h });
  if (e instanceof AuthError) return Response.json({ ok: false, error: e.message }, { status: 401, headers: h });
  const code = (e as { code?: unknown })?.code;
  if (code === 11000) return Response.json({ ok: false, error: "Duplicate record" }, { status: 409, headers: h });
  console.error("API error:", e);
  return Response.json({ ok: false, error: "Internal server error" }, { status: 500, headers: h });
}

export async function readJson(request: Request): Promise<unknown> {
  try { return await request.json(); } catch { throw new HttpError(400, "Body must be JSON"); }
}

export const SESSION_COOKIE = "yfp_session";

export async function getSession(request: Request): Promise<(SessionPayload & { isOwner: boolean }) | null> {
  const secret = process.env["SESSION_SECRET"];
  if (!secret) throw new HttpError(503, "Sessions are not configured");
  const auth = request.headers.get("authorization");
  let token = auth?.startsWith("Bearer ") ? auth.slice(7) : undefined;
  if (!token) {
    const m = (request.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
    token = m?.[1];
  }
  if (!token) return null;
  const s = await verifySession(token, secret);
  return { ...s, isOwner: isOwnerId(s.tgId, process.env["OWNER_TELEGRAM_ID"]) };
}

export async function requireUser(request: Request) {
  const s = await getSession(request);
  if (!s) throw new HttpError(401, "Sign in required");
  return s;
}

export async function requireOwner(request: Request) {
  const s = await requireUser(request);
  if (!s.isOwner) throw new HttpError(403, "Owner only");
  return s;
}

/** Signed-in user whose account the Owner has not banned or deactivated. Checked against MongoDB on every protected call. */
export async function requireActiveUser(db: import("mongodb").Db, s: { tgId: number }) {
  const user = await db.collection("users").findOne({ telegram_id: s.tgId });
  if (!user) throw new HttpError(404, "User not found");
  if (user["account_status"] === "banned") throw new HttpError(403, "This account is banned");
  if (user["account_status"] === "inactive") throw new HttpError(403, "This account is deactivated");
  return user;
}
