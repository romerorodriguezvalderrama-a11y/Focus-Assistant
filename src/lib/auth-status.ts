import { getViewer } from "./viewer";
import {
  databaseConfigured,
  googleOAuthConfigured,
  isHostedRuntime,
  isLocalDevRuntime,
} from "./env";
import { googleCallbackUrl, requestOrigin, GOOGLE_CALLBACK_PATH } from "./origin";

export type AuthStatus = {
  signedIn: boolean;
  simulated: boolean;
  googleConfigured: boolean;
  databaseConfigured: boolean;
  hosted: boolean;
  localDev: boolean;
  canUseApp: boolean;
  setupRequired: boolean;
  origin: string;
  callbackPath: string;
  callbackUrl: string;
  missing: string[];
  viewer: { name: string; email: string } | null;
};

export async function getAuthStatus(request: Request): Promise<AuthStatus> {
  const hosted = isHostedRuntime();
  const googleConfigured = googleOAuthConfigured();
  const hasDatabase = databaseConfigured() || !hosted;
  const missing: string[] = [];
  if (hosted && !databaseConfigured()) missing.push("DATABASE_URL");
  if (hosted && !googleConfigured) {
    missing.push("GOOGLE_CLIENT_ID");
    missing.push("GOOGLE_CLIENT_SECRET");
  }

  let viewer = null;
  try {
    viewer = await getViewer(request);
  } catch {
    viewer = null;
  }

  const signedIn = Boolean(viewer);
  const setupRequired = hosted && missing.length > 0;

  return {
    signedIn,
    simulated: viewer?.simulated ?? false,
    googleConfigured,
    databaseConfigured: hasDatabase,
    hosted,
    localDev: isLocalDevRuntime(),
    canUseApp: signedIn && hasDatabase,
    setupRequired,
    origin: requestOrigin(request),
    callbackPath: GOOGLE_CALLBACK_PATH,
    callbackUrl: googleCallbackUrl(request),
    missing,
    viewer: viewer ? { name: viewer.name, email: viewer.email } : null,
  };
}
