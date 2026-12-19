import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { correctLog, getState } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { itemId?: string; action?: string };
      const action = body.action === "mute_sender" || body.action === "mute_topic" ? body.action : "important";
      await correctLog(viewer, clip(body.itemId, 80), action);
      return json(await getState(viewer));
    },
    true,
  );
}
