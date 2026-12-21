import { getAuthStatus } from "@/lib/auth-status";
import { requestOrigin } from "@/lib/origin";
import { getViewer } from "@/lib/viewer";

export async function GET(request: Request) {
  const origin = requestOrigin(request);
  const status = await getAuthStatus(request);
  const viewer = await getViewer(request).catch(() => null);

  if (viewer && status.canUseApp) {
    return Response.redirect(`${origin}/`, 302);
  }
  if (status.googleConfigured && status.databaseConfigured) {
    return Response.redirect(`${origin}/api/auth/google?intent=signin&returnTo=/`, 302);
  }
  if (status.setupRequired) {
    return Response.redirect(`${origin}/setup`, 302);
  }
  return Response.redirect(`${origin}/`, 302);
}
