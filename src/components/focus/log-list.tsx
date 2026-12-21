"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFocus } from "./provider";
import type { LogItem, Priority } from "@/lib/types";

const FILTERS = ["all", "high", "medium", "low", "corrected"] as const;

export function LogList({ compact = false }: { compact?: boolean }) {
  const { state, busy, run } = useFocus();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const items = useMemo(() => {
    const log = state?.log ?? [];
    return log.filter((item) => {
      const priority = item.correctedPriority ?? item.priority;
      if (filter === "all") return true;
      if (filter === "corrected") return Boolean(item.correction);
      return priority === filter;
    });
  }, [state?.log, filter]);

  if (!state) return null;

  return (
    <div className="flex flex-col gap-4">
      {!compact ? (
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={filter === item ? "default" : "outline"}
              onClick={() => setFilter(item)}
            >
              {item === "all" ? "All" : item[0].toUpperCase() + item.slice(1)}
            </Button>
          ))}
        </div>
      ) : null}

      {state.gate.logClearedNote ? (
        <p className="text-sm text-muted-foreground">{state.gate.logClearedNote}</p>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center">
          <p className="font-heading text-2xl">Nothing in this view</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Run a scan, or change the filter. Filtered mail stays in Tartarus until the plan’s retention window ends.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <LogCard key={item.id} item={item} busy={busy} onCorrect={(action) => run("/api/log/correct", { itemId: item.id, action })} />
          ))}
        </ul>
      )}
    </div>
  );
}

function LogCard({
  item,
  busy,
  onCorrect,
}: {
  item: LogItem;
  busy: boolean;
  onCorrect: (action: "important" | "mute_sender" | "mute_topic") => void;
}) {
  const priority = item.correctedPriority ?? item.priority;
  return (
    <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">
            {item.fromName} · {item.fromEmail}
          </p>
          <h3 className="mt-1 text-lg leading-snug">{item.subject}</h3>
        </div>
        <PriorityBadge priority={priority} corrected={Boolean(item.correction)} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{item.snippet}</p>
      <p className="mt-2 text-sm">{item.reason}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button size="sm" disabled={busy} onClick={() => onCorrect("important")}>
          This was actually important
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => onCorrect("mute_sender")}>
          Always mute this sender
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => onCorrect("mute_topic")}>
          Always mute this topic
        </Button>
      </div>
    </li>
  );
}

function PriorityBadge({ priority, corrected }: { priority: Priority; corrected: boolean }) {
  const label = priority === "high" ? "High" : priority === "medium" ? "Medium" : "Low";
  return (
    <Badge variant={priority === "high" ? "default" : "secondary"}>
      {label}
      {corrected ? " · corrected" : ""}
    </Badge>
  );
}
