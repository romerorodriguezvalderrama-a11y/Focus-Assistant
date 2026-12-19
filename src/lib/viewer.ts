import { requireIdentity } from "../../cursor/identity";
import { json } from "./http";

export type Viewer = {
  ownerKey: string;
  name: string;
  email: string;
  simulated: boolean;
};

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return json({ error: "This app is for a signed-in person." }, 403);
  }
  return {
    ownerKey: `${identity.stage}:${identity.sub}`,
    name: identity.name || "there",
    email: identity.email,
    simulated: identity.simulated,
  };
}
