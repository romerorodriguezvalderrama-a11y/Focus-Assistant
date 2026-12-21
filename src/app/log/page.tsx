"use client";

import { LogCheckPanel } from "@/components/focus/log-check-panel";
import { LogList } from "@/components/focus/log-list";
import { useFocus } from "@/components/focus/provider";

function preferenceLabel(kind: string): string {
  if (kind === "important_sender") return "Watch sender";
  if (kind === "important_topic") return "Watch topic";
  if (kind === "mute_sender") return "Mute sender";
  if (kind === "mute_topic") return "Mute topic";
  return "Note";
}

export default function LogPage() {
  return <LogScreen />;
}

function LogScreen() {
  const { state } = useFocus();
  if (!state) return null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-4xl">Tartarus</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Filtered mail is kept here so you can review it. {state.capabilities.retentionLabel} Correct a row and the next
          scan uses the new preference.
        </p>
      </div>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Automatic monitoring</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Hermes applies these saved rules on every scan, including watches added with “Watch for this automatically from
          now on.” Automatic monitoring does not use the on-demand weekly quota.
        </p>
        {state.preferences.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No saved rules yet. Onboarding, chat, corrections, and promoted watches add them here.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {state.preferences.map((pref) => (
              <li key={pref.id} className="rounded-full bg-secondary px-3 py-1 text-sm">
                {preferenceLabel(pref.kind)}: {pref.value}
              </li>
            ))}
          </ul>
        )}
      </section>
      <LogCheckPanel />
      <LogList />
    </div>
  );
}
