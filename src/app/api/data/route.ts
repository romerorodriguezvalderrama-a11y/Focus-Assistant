import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { deleteAllData, getState } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      await deleteAllData(viewer);
      return json(await getState(viewer));
    },
    true,
  );
}
