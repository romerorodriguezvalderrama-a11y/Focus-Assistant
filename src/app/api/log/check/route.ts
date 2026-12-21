import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { getState, runLogCheck } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { query?: string };
      await runLogCheck(viewer, clip(body.query, 180));
      return json(await getState(viewer));
    },
    true,
  );
}
