import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { allowLocalPglite, databaseConfigured, explicitAuthSecret, isHostedRuntime } from "./env";
import { cookieSecure, expireCookie, readCookie, serializeCookie } from "./cookies";

export const SESSION_COOKIE = "fa_session";
export const OAUTH_COOKIE = "fa_oauth";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const OAUTH_TTL_SECONDS = 60 * 10;
const SECRET_NAME = "auth_session_secret";

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
};

type SessionPayload = SessionUser & { exp: number };
export type OAuthIntent = "signin" | "gmail";
export type OAuthCookiePayload = {
  state: string;
  verifier: string;
  intent: OAuthIntent;
  returnTo: string;
  exp: number;
};

const secretCache = globalThis as unknown as { authSecret?: Promise<string> };

export async function createSessionCookie(request: Request, user: SessionUser): Promise<string> {
  const token = await signPayload({
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: SESSION_TTL_SECONDS,
    httpOnly: true,
    secure: cookieSecure(request),
    sameSite: "lax",
  });
}

export function clearSessionCookie(request: Request): string {
  return expireCookie(SESSION_COOKIE, cookieSecure(request));
}

export async function readSession(request: Request): Promise<SessionUser | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const payload = await verifyPayload<SessionPayload>(token);
  if (!payload || typeof payload.sub !== "string" || payload.sub === "") return null;
  if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return null;
  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    name: typeof payload.name === "string" ? payload.name : "",
  };
}

export async function createOAuthCookie(request: Request, payload: Omit<OAuthCookiePayload, "exp">): Promise<string> {
  const token = await signPayload({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + OAUTH_TTL_SECONDS,
  });
  return serializeCookie(OAUTH_COOKIE, token, {
    maxAge: OAUTH_TTL_SECONDS,
    httpOnly: true,
    secure: cookieSecure(request),
    sameSite: "lax",
  });
}

export function clearOAuthCookie(request: Request): string {
  return expireCookie(OAUTH_COOKIE, cookieSecure(request));
}

export async function readOAuthCookie(request: Request): Promise<OAuthCookiePayload | null> {
  const token = readCookie(request, OAUTH_COOKIE);
  if (!token) return null;
  const payload = await verifyPayload<OAuthCookiePayload>(token);
  if (!payload || typeof payload.state !== "string" || typeof payload.verifier !== "string") return null;
  if (payload.intent !== "signin" && payload.intent !== "gmail") return null;
  if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return null;
  return {
    state: payload.state,
    verifier: payload.verifier,
    intent: payload.intent,
    returnTo: safeReturnTo(payload.returnTo),
    exp: payload.exp,
  };
}

export function safeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value.slice(0, 180);
}

export function randomUrlToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

async function signPayload(payload: unknown): Promise<string> {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", await authSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

async function verifyPayload<T>(token: string): Promise<T | null> {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = createHmac("sha256", await authSecret()).update(body).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

async function authSecret(): Promise<string> {
  secretCache.authSecret ??= loadAuthSecret().catch((error: unknown) => {
    secretCache.authSecret = undefined;
    throw error;
  });
  return secretCache.authSecret;
}

async function loadAuthSecret(): Promise<string> {
  const explicit = explicitAuthSecret();
  if (explicit) return explicit;

  if (databaseConfigured() || allowLocalPglite()) {
    const existing = await sql<{ value: string }>("select value from app_secrets where name = $1", [SECRET_NAME]);
    if (existing[0]?.value) return existing[0].value;
    const generated = randomBytes(32).toString("base64");
    await sql("insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing", [
      SECRET_NAME,
      generated,
    ]);
    const stored = await sql<{ value: string }>("select value from app_secrets where name = $1", [SECRET_NAME]);
    if (stored[0]?.value) return stored[0].value;
  }

  if (!isHostedRuntime()) return "focus-assistant-local-dev-secret";
  throw new Error("AUTH_SECRET is not set.");
}
