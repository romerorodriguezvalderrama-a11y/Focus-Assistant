import { createHash } from "node:crypto";
import { googleClientId, googleClientSecret, googleOAuthConfigured } from "./env";
import { googleCallbackUrl } from "./origin";
import { randomUrlToken, type OAuthIntent } from "./session";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
};

export type GoogleTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  scope: string;
};

export function googleSignInScopes(): string {
  return "openid email profile";
}

export function googleGmailScopes(): string {
  return "openid email profile https://www.googleapis.com/auth/gmail.readonly";
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = randomUrlToken(32);
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function googleAuthorizeUrl(options: {
  request: Request;
  state: string;
  challenge: string;
  intent: OAuthIntent;
}): string {
  if (!googleOAuthConfigured()) {
    throw new Error("Google OAuth is not configured.");
  }
  const params = new URLSearchParams({
    client_id: googleClientId(),
    redirect_uri: googleCallbackUrl(options.request),
    response_type: "code",
    scope: options.intent === "gmail" ? googleGmailScopes() : googleSignInScopes(),
    state: options.state,
    code_challenge: options.challenge,
    code_challenge_method: "S256",
    include_granted_scopes: "true",
    access_type: options.intent === "gmail" ? "offline" : "online",
    prompt: options.intent === "gmail" ? "consent" : "select_account",
  });
  return `${AUTH_URL}?${params.toString()}`;
}

export async function exchangeGoogleCode(options: {
  request: Request;
  code: string;
  verifier: string;
}): Promise<GoogleTokens> {
  const body = new URLSearchParams({
    client_id: googleClientId(),
    client_secret: googleClientSecret(),
    code: options.code,
    code_verifier: options.verifier,
    grant_type: "authorization_code",
    redirect_uri: googleCallbackUrl(options.request),
  });
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(12000),
  });
  const json = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
  };
  if (!response.ok || !json.access_token) {
    throw new Error(json.error || "Google did not return an access token.");
  }
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? null,
    expiresAt: json.expires_in ? new Date(Date.now() + json.expires_in * 1000) : null,
    scope: json.scope ?? "",
  };
}

export async function refreshGoogleAccessToken(refreshToken: string): Promise<GoogleTokens> {
  const body = new URLSearchParams({
    client_id: googleClientId(),
    client_secret: googleClientSecret(),
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(12000),
  });
  const json = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
  };
  if (!response.ok || !json.access_token) {
    throw new Error(json.error || "Google could not refresh the Gmail token.");
  }
  return {
    accessToken: json.access_token,
    refreshToken,
    expiresAt: json.expires_in ? new Date(Date.now() + json.expires_in * 1000) : null,
    scope: json.scope ?? "",
  };
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const response = await fetch(USERINFO_URL, {
    headers: { authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(12000),
  });
  const json = (await response.json().catch(() => ({}))) as {
    sub?: string;
    email?: string;
    name?: string;
  };
  if (!response.ok || !json.sub) {
    throw new Error("Google did not return a signed-in profile.");
  }
  return {
    sub: json.sub,
    email: json.email ?? "",
    name: json.name ?? "",
  };
}
