import { getIdentity } from "../../cursor/identity";
import { json } from "./http";
import { readSession } from "./session";

export type Viewer = {
  ownerKey: string;
  name: string;
  email: string;
  simulated: boolean;
};

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const viewer = await getViewer(request);
  if (viewer) return viewer;
  return json({ error: "Sign in to continue.", code: "unauthenticated" }, 401);
}

export async function getViewer(request: Request): Promise<Viewer | null> {
  const session = await readSession(request);
  if (session) {
    return {
      ownerKey: `google:${session.sub}`,
      name: session.name || "there",
      email: session.email,
      simulated: false,
    };
  }

  const identity = await getIdentity(request);
  if (identity.verified && identity.kind === "person") {
    return {
      ownerKey: `${identity.stage}:${identity.sub}`,
      name: identity.name || "there",
      email: identity.email,
      simulated: identity.simulated,
    };
  }

  return null;
}
