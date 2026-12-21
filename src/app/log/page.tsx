"use client";

import { LogCheckPanel } from "@/components/focus/log-check-panel";
import { LogList } from "@/components/focus/log-list";
import { useFocus } from "@/components/focus/provider";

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
      <LogCheckPanel />
      <LogList />
    </div>
  );
}
