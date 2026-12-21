import { appUrlOverride } from "./env";

export const GOOGLE_CALLBACK_PATH = "/api/auth/google/callback";

export function requestOrigin(request: Request): string {
  const override = appUrlOverride();
  if (override) return override;

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  if (host) {
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto = forwardedProto || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export function googleCallbackUrl(request: Request): string {
  return `${requestOrigin(request)}${GOOGLE_CALLBACK_PATH}`;
}
