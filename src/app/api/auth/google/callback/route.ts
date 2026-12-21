import { exchangeGoogleCode, fetchGoogleProfile } from "@/lib/google-oauth";
import { requestOrigin } from "@/lib/origin";
import {
  clearOAuthCookie,
  createSessionCookie,
  readOAuthCookie,
} from "@/lib/session";
import { connectGmailSource } from "@/lib/store";
import { getViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  const origin = requestOrigin(request);
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const oauth = await readOAuthCookie(request);
  const clearOauth = clearOAuthCookie(request);

  const fail = (reason: string) =>
    redirectWithCookies(`${origin}/?auth=${encodeURIComponent(reason)}`, [clearOauth]);

  if (error) return fail("denied");
  if (!oauth || !code || !state || state !== oauth.state) return fail("invalid");

  try {
    const tokens = await exchangeGoogleCode({ request, code, verifier: oauth.verifier });
    const profile = await fetchGoogleProfile(tokens.accessToken);
    const sessionCookie = await createSessionCookie(request, {
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
    });

    if (oauth.intent === "gmail") {
      const requestWithSession = new Request(request.url, {
        headers: appendCookie(request.headers, sessionCookie),
      });
      const viewer = (await getViewer(requestWithSession)) ?? {
        ownerKey: `google:${profile.sub}`,
        name: profile.name || "there",
        email: profile.email,
        simulated: false,
      };
      await connectGmailSource(viewer, {
        accountEmail: profile.email,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
      });
    }

    return redirectWithCookies(`${origin}${oauth.returnTo}`, [sessionCookie, clearOauth]);
  } catch {
    return fail("failed");
  }
}

function appendCookie(headers: Headers, setCookie: string): Headers {
  const next = new Headers(headers);
  const pair = setCookie.split(";")[0] ?? "";
  const existing = next.get("cookie");
  next.set("cookie", existing ? `${existing}; ${pair}` : pair);
  return next;
}

function redirectWithCookies(location: string, cookies: string[]): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "private, no-store",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}
