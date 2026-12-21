import { getAuthStatus } from "@/lib/auth-status";
import { json } from "@/lib/http";

export async function GET(request: Request) {
  try {
    return json(await getAuthStatus(request));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read sign-in status.";
    return json({ error: message }, 500);
  }
}
