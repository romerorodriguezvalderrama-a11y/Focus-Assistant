import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { connectSource, disconnectSource, getState } from "@/lib/store";
import type { SourceKind } from "@/lib/types";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as { kind?: string; action?: string; sourceId?: string };
      if (body.action === "disconnect") {
        await disconnectSource(viewer, clip(body.sourceId, 80));
      } else {
        const kind: SourceKind = body.kind === "google_account" ? "google_account" : "email";
        await connectSource(viewer, kind);
      }
      return json(await getState(viewer));
    },
    true,
  );
}
