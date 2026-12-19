import { json, refuseCrossSite } from "./http";
import { requireViewer, type Viewer } from "./viewer";

export async function withViewer(
  request: Request,
  handler: (viewer: Viewer) => Promise<Response>,
  mutating = false,
): Promise<Response> {
  if (mutating) {
    const blocked = refuseCrossSite(request);
    if (blocked) return blocked;
  }
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  try {
    return await handler(viewer);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong.";
    return json({ error: message }, 400);
  }
}
