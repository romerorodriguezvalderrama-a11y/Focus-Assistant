import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { runScan } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { mode?: string };
      const mode = body.mode === "sample" ? "sample" : "on_demand";
      return json(await runScan(viewer, mode));
    },
    true,
  );
}
