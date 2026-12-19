import { withViewer } from "@/lib/api";
import { clip, json } from "@/lib/http";
import { completeOnboarding, getState, saveOnboardingAnswers } from "@/lib/store";

export async function POST(request: Request) {
  return withViewer(
    request,
    async (viewer) => {
      const body = (await request.json().catch(() => ({}))) as {
        action?: string;
        important?: unknown;
        later?: unknown;
        sender?: unknown;
        quiet?: unknown;
      };
      if (body.action === "complete") {
        await completeOnboarding(viewer);
      } else {
        await saveOnboardingAnswers(viewer, {
          important: stringList(body.important),
          later: stringList(body.later),
          sender: clip(body.sender, 80),
          quiet: body.quiet === true,
        });
      }
      return json(await getState(viewer));
    },
    true,
  );
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 40)).slice(0, 6);
}
