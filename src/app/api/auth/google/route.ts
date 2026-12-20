import { googleOAuthConfigured } from "@/lib/env";
import { googleAuthorizeUrl, createPkcePair } from "@/lib/google-oauth";
import { json } from "@/lib/http";
import { requestOrigin } from "@/lib/origin";
import {
  createOAuthCookie,
  randomUrlToken,
  safeReturnTo,
  type OAuthIntent,
} from "@/lib/session";
import { getViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  if (!googleOAuthConfigured()) {
    return json(
      {
        error: "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
        code: "oauth_unconfigured",
      },
      503,
    );
  }

  const url = new URL(request.url);
  const intent: OAuthIntent = url.searchParams.get("intent") === "gmail" ? "gmail" : "signin";
  const returnTo = safeReturnTo(url.searchParams.get("returnTo") || (intent === "gmail" ? "/settings" : "/"));

  if (intent === "gmail") {
    const viewer = await getViewer(request);
    if (!viewer) {
      return Response.redirect(`${requestOrigin(request)}/?auth=signin`, 302);
    }
  }

  const { verifier, challenge } = createPkcePair();
  const state = randomUrlToken(24);
  const location = googleAuthorizeUrl({ request, state, challenge, intent });
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Set-Cookie": await createOAuthCookie(request, { state, verifier, intent, returnTo }),
      "Cache-Control": "private, no-store",
    },
  });
}
