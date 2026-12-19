import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { getState, sendChat } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { message?: string };
      await sendChat(viewer, clip(body.message, 1000));
      return json(await getState(viewer));
    },
    true,
  );
}
