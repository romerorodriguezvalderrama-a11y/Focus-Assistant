import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { getState, promoteLogCheck } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { checkId?: string };
      await promoteLogCheck(viewer, clip(body.checkId, 80));
      return json(await getState(viewer));
    },
    true,
  );
}
