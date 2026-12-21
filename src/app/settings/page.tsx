"use client";

import Link from "next/link";
import { useFocus } from "@/components/focus/provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  return <SettingsScreen />;
}

function SettingsScreen() {
  const { state, busy, run } = useFocus();
  if (!state) return null;
  const profile = state.profile;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-4xl">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Privacy, sources, quiet hours, and your data.{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            Read the privacy note
          </Link>
          .
        </p>
      </div>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Sources</h2>
        <ul className="mt-3 flex flex-col gap-3">
          {state.sources.length === 0 ? <li className="text-sm text-muted-foreground">No source connected.</li> : null}
          {state.sources.map((source) => (
            <li key={source.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{source.accountLabel}</p>
                <p className="text-sm text-muted-foreground">
                  {source.accountEmail}
                  {source.sample ? " · sample data" : ""}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => run("/api/sources", { action: "disconnect", sourceId: source.id })}
              >
                Disconnect
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {state.sources.every((source) => source.kind !== "email") ? (
            state.capabilities.gmailLive ? (
              <a href="/api/auth/google?intent=gmail&returnTo=/settings">
                <Button disabled={busy}>Connect Gmail</Button>
              </a>
            ) : (
              <Button disabled={busy} onClick={() => run("/api/sources", { kind: "email" })}>
                Connect Gmail
              </Button>
            )
          ) : null}
          {state.capabilities.googleLimit > 0 && state.sources.every((source) => source.kind !== "google_account") ? (
            <Button variant="outline" disabled={busy} onClick={() => run("/api/sources", { kind: "google_account" })}>
              Connect Google account
            </Button>
          ) : null}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {profile.plan === "free"
            ? "Free allows 1 Gmail account."
            : "Plus allows 1 email account and 1 Google account."}
        </p>
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Digests and quiet hours</h2>
        <p className="mt-2 text-sm text-muted-foreground">{state.capabilities.digestLabel}.</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Label htmlFor="digest">Show a digest</Label>
          <Switch
            id="digest"
            checked={profile.digestEnabled}
            onCheckedChange={(checked) => run("/api/settings", { digestEnabled: Boolean(checked) })}
          />
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Label htmlFor="quiet">Quiet hours</Label>
          <Switch
            id="quiet"
            checked={profile.quietHoursEnabled}
            onCheckedChange={(checked) => run("/api/settings", { quietHoursEnabled: Boolean(checked) })}
          />
        </div>
        {state.capabilities.quietHoursEditable ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm">
              Starts
              <input
                className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2"
                type="time"
                value={profile.quietStart}
                onChange={(event) => run("/api/settings", { quietStart: event.target.value })}
              />
            </label>
            <label className="text-sm">
              Ends
              <input
                className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2"
                type="time"
                value={profile.quietEnd}
                onChange={(event) => run("/api/settings", { quietEnd: event.target.value })}
              />
            </label>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Free quiet hours use 6:00pm–8:00am. Plus lets you set the window.
          </p>
        )}
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Security in this version</h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
          <li>Standard security: signed-in sessions, and mail tokens encrypted before storage when a live connection exists.</li>
          <li>Focus Assistant never stores a mail password.</li>
          <li>Premium and Super security controls are designed for later and are not switched on yet.</li>
        </ul>
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Plan</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You are on {profile.plan === "super" ? "Super" : profile.plan === "premium" ? "Premium" : profile.plan === "plus" ? "Plus" : "Free"}.
          This preview switches plans without a charge. {state.capabilities.logCheckLabel}.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/plans">
            <Button variant="outline">Compare plans</Button>
          </Link>
          {profile.plan !== "plus" ? (
            <Button disabled={busy} onClick={() => run("/api/plan", { plan: "plus" })}>
              Switch to Plus
            </Button>
          ) : null}
          {profile.plan !== "premium" ? (
            <Button variant="outline" disabled={busy} onClick={() => run("/api/plan", { plan: "premium" })}>
              Switch to Premium
            </Button>
          ) : null}
          {profile.plan !== "super" ? (
            <Button variant="outline" disabled={busy} onClick={() => run("/api/plan", { plan: "super" })}>
              Switch to Super
            </Button>
          ) : null}
          {profile.plan !== "free" ? (
            <Button variant="outline" disabled={busy} onClick={() => run("/api/plan", { plan: "free" })}>
              Return to Free
            </Button>
          ) : null}
        </div>
      </section>

      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Delete data</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This removes sources, preferences, chat, usage, and Tartarus from Focus Assistant. It does not delete mail in Gmail.
        </p>
        <Button className="mt-4" variant="destructive" disabled={busy} onClick={() => run("/api/data")}>
          Delete my Focus Assistant data
        </Button>
      </section>
    </div>
  );
}
