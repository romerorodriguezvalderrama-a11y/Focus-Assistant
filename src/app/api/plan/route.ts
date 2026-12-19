import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { getState, setPlan } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { plan?: string };
      if (body.plan !== "free" && body.plan !== "plus") {
        return json({ error: "Only Free and Plus can be selected in this version." }, 400);
      }
      await setPlan(viewer, body.plan);
      return json(await getState(viewer));
    },
    true,
  );
}
