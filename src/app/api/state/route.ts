import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { getState } from "@/lib/store";

export async function GET(request: Request) {
  return withViewer(request, async (viewer) => json(await getState(viewer)));
}
