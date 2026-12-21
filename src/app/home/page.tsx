"use client";

import Link from "next/link";
import { useFocus } from "@/components/focus/provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return <HomeScreen />;
}

function HomeScreen() {
  const { state, busy, run } = useFocus();
  if (!state) return null;
  const high = state.log.filter((item) => (item.correctedPriority ?? item.priority) === "high").slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">On-demand scan</p>
          <h1 className="text-4xl">Scan when you are ready</h1>
        </div>
        <Button size="lg" disabled={busy || !state.gate.canScan} onClick={() => run("/api/scan", { mode: "on_demand" })}>
          {busy ? "Scanning…" : "Scan now"}
        </Button>
      </div>

      {state.gate.scanBlockedReason ? (
        <p className="rounded-2xl bg-accent px-4 py-3 text-sm">{state.gate.scanBlockedReason}</p>
      ) : null}

      {state.gate.inQuietHours ? (
        <p className="rounded-2xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
          Quiet hours are on. The digest stays quiet until {state.profile.quietEnd}. You can still scan and correct Tartarus.
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Meter label="Scans left today" value={`${state.usage.scansRemaining} / ${state.usage.scansLimit}`} />
        <Meter label="Chat left today" value={`${state.usage.chatsRemaining} / ${state.usage.chatsLimit}`} />
        <Meter
          label={state.usage.logCheckWindow === "week" ? "Tartarus checks left this week" : "Tartarus checks left today"}
          value={state.usage.logChecksUnlimited ? "Unlimited" : `${state.usage.logChecksRemaining} / ${state.usage.logChecksLimit}`}
        />
        <Meter label="Sources" value={`${state.sources.length} connected`} />
      </section>

      {state.digest ? (
        <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl">{state.digest.title}</h2>
            <Badge variant="secondary">{state.capabilities.digestLabel}</Badge>
          </div>
          <p className="mt-2 text-muted-foreground">{state.digest.body}</p>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Worth a look</h2>
          <Link href="/log" className="text-sm underline underline-offset-2">
            Open Tartarus
          </Link>
        </div>
        {high.length === 0 ? (
          <p className="text-sm text-muted-foreground">No high-priority items in the current Tartarus.</p>
        ) : (
          <ul className="grid gap-3">
            {high.map((item) => (
              <li key={item.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
                <p className="text-sm text-muted-foreground">{item.fromName}</p>
                <p className="font-medium">{item.subject}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Meter({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl">{value}</p>
    </div>
  );
}
