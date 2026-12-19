import { withViewer } from "@/lib/api";
import { json } from "@/lib/http";
import { getState, setTimezone, updateSettings } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as {
        digestEnabled?: boolean;
        quietHoursEnabled?: boolean;
        quietStart?: string;
        quietEnd?: string;
        timezone?: string;
      };
      if (typeof body.timezone === "string" && Object.keys(body).length === 1) {
        await setTimezone(viewer, body.timezone);
      } else {
        await updateSettings(viewer, body);
      }
      return json(await getState(viewer));
    },
    true,
  );
}
