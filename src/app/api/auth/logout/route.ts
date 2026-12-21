import { json, refuseCrossSite } from "@/lib/http";
import { clearSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "private, no-store",
      "Set-Cookie": clearSessionCookie(request),
    },
  });
}

export async function GET() {
  return json({ error: "Use POST to sign out." }, 405);
}
