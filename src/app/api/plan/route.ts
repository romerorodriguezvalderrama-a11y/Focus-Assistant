import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { isPlanId } from "@/lib/plans";
import { getState, setPlan } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { plan?: string };
      if (!body.plan || !isPlanId(body.plan)) {
        return json({ error: "Choose Free, Plus, Premium, or Super." }, 400);
      }
      await setPlan(viewer, body.plan);
      return json(await getState(viewer));
    },
    true,
  );
}
