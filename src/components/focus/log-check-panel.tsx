"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useFocus } from "./provider";
import type { LogCheck, Priority } from "@/lib/types";

export function logCheckRemainingLabel(usage: {
  logChecksUnlimited: boolean;
  logChecksRemaining: number | null;
  logChecksLimit: number | null;
  logCheckWindow: "day" | "week" | "unlimited";
}): string {
  if (usage.logChecksUnlimited) return "Unlimited";
  const windowLabel = usage.logCheckWindow === "week" ? "left this week" : "left today";
  return `${usage.logChecksRemaining ?? 0} of ${usage.logChecksLimit ?? 0} ${windowLabel}`;
}

export function LogCheckPanel() {
  const { state, busy, run } = useFocus();
  const [query, setQuery] = useState("");
  if (!state) return null;

  const remaining = logCheckRemainingLabel(state.usage);
  const exhausted = !state.usage.logChecksUnlimited && (state.usage.logChecksRemaining ?? 0) <= 0;
  const latest = state.lastLogCheck;
  const exhaustedCopy =
    state.usage.logCheckWindow === "week"
      ? "You have used this week’s on-demand Tartarus checks on this plan. Automatic rules still run on the next scan."
      : "You have used today’s on-demand Tartarus checks on this plan. Automatic rules still run on the next scan.";

  return (
    <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl">Ask Hermes to check Tartarus</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Automatic rules still watch what you already saved. Use an on-demand check for a new sender, topic, keyword,
            or recently filtered mail.
          </p>
        </div>
        <p className="text-sm font-medium">{remaining}</p>
      </div>

      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={async (event) => {
          event.preventDefault();
          const next = await run("/api/log/check", { query });
          if (next) setQuery("");
        }}
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Maya Chen, contract, or low-priority mail"
          disabled={busy || exhausted}
        />
        <Button type="submit" disabled={busy || exhausted || !query.trim()}>
          {busy ? "Checking…" : "Check Tartarus"}
        </Button>
      </form>

      {exhausted ? (
        <p className="mt-3 text-sm text-muted-foreground">{exhaustedCopy}</p>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{state.capabilities.logCheckLabel}.</p>
      )}

      {latest ? <LogCheckResult check={latest} busy={busy} onWatch={() => run("/api/log/check/watch", { checkId: latest.id })} /> : null}
    </section>
  );
}

function LogCheckResult({
  check,
  busy,
  onWatch,
}: {
  check: LogCheck;
  busy: boolean;
  onWatch: () => void;
}) {
  return (
    <div className="mt-5 flex flex-col gap-3">
      <p className="text-sm">{check.summary}</p>
      {check.matches.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {check.matches.map((item) => (
            <li key={item.id} className="rounded-2xl bg-background px-4 py-3 ring-1 ring-foreground/10">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {item.fromName} · {item.fromEmail}
                  </p>
                  <p className="font-medium">{item.subject}</p>
                </div>
                <PriorityBadge priority={item.priority} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{item.reason}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {check.watchValue ? (
        check.promotedAt ? (
          <p className="text-sm text-muted-foreground">Watching “{check.watchValue}” automatically from now on.</p>
        ) : (
          <Button className="self-start" disabled={busy} onClick={onWatch}>
            Watch for this automatically from now on
          </Button>
        )
      ) : null}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const label = priority === "high" ? "High" : priority === "medium" ? "Medium" : "Low";
  return <Badge variant={priority === "high" ? "default" : "secondary"}>{label}</Badge>;
}
