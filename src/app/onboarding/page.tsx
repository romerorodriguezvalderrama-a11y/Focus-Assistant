"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFocus } from "@/components/focus/provider";
import { LogList } from "@/components/focus/log-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const IMPORTANT = ["Clients", "My manager", "Deadlines", "Family", "Security alerts"];
const LATER = ["Newsletters", "Promotions", "Social notifications", "Receipts"];

export default function OnboardingPage() {
  return <Onboarding />;
}

function Onboarding() {
  const { state, busy, run } = useFocus();
  const router = useRouter();
  const [important, setImportant] = useState<string[]>(["Deadlines"]);
  const [later, setLater] = useState<string[]>(["Newsletters", "Promotions"]);
  const [sender, setSender] = useState("");
  const [quiet, setQuiet] = useState(true);

  const step = useMemo(() => {
    if (!state) return "privacy";
    if (!state.profile.privacyAckAt) return "privacy";
    if (!state.sources.some((source) => source.kind === "email")) return "connect";
    if (state.profile.onboardingStep === "questions" || state.preferences.length === 0) return "questions";
    if (state.log.length === 0) return "scan";
    return "review";
  }, [state]);

  useEffect(() => {
    if (state?.profile.onboardedAt) router.replace("/home");
  }, [state?.profile.onboardedAt, router]);

  if (!state || state.profile.onboardedAt) return null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <p className="text-sm text-muted-foreground">Setup · about two minutes</p>
      {step === "privacy" ? (
        <section className="flex flex-col gap-4">
          <h1 className="text-4xl">A short privacy note first</h1>
          <p className="text-muted-foreground">
            Focus Assistant reads mail you ask it to scan, keeps filtered items in Tartarus instead of deleting them, and lets you
            correct every result. Disconnect or delete your data from Settings.
          </p>
          <Button disabled={busy} onClick={() => run("/api/privacy")}>
            Continue
          </Button>
        </section>
      ) : null}

      {step === "connect" ? (
        <section className="flex flex-col gap-4">
          <h1 className="text-4xl">Connect Gmail</h1>
          <p className="text-muted-foreground">
            Free includes one Gmail account. This version asks for scan access only when you connect, and it never stores
            a password.
          </p>
          {!state.capabilities.gmailLive ? (
            <p className="rounded-2xl bg-accent px-4 py-3 text-sm">
              Live Gmail credentials are not configured, so Connect attaches a sample inbox labeled as sample data.
            </p>
          ) : (
            <p className="rounded-2xl bg-accent px-4 py-3 text-sm">
              Connect Gmail opens Google and asks for read-only mailbox access. Focus Assistant never stores your mail
              password.
            </p>
          )}
          {state.capabilities.gmailLive ? (
            <a href="/api/auth/google?intent=gmail&returnTo=/onboarding">
              <Button disabled={busy}>Connect Gmail</Button>
            </a>
          ) : (
            <Button disabled={busy} onClick={() => run("/api/sources", { kind: "email" })}>
              Connect Gmail
            </Button>
          )}
        </section>
      ) : null}

      {step === "questions" ? (
        <section className="flex flex-col gap-5">
          <h1 className="text-4xl">What should get through?</h1>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Always important</legend>
            <ChipRow options={IMPORTANT} selected={important} onChange={setImportant} />
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Can wait</legend>
            <ChipRow options={LATER} selected={later} onChange={setLater} />
          </fieldset>
          <label className="flex flex-col gap-2 text-sm font-medium">
            A sender to always prioritize
            <Input value={sender} onChange={(event) => setSender(event.target.value)} placeholder="Maya Chen or maya@northline.studio" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={quiet} onChange={(event) => setQuiet(event.target.checked)} />
            Keep quiet hours on from 6:00pm to 8:00am
          </label>
          <Button
            disabled={busy}
            onClick={() =>
              run("/api/onboarding", {
                important,
                later,
                sender,
                quiet,
              })
            }
          >
            Save and continue
          </Button>
        </section>
      ) : null}

      {step === "scan" ? (
        <section className="flex flex-col gap-4">
          <h1 className="text-4xl">Run a sample scan</h1>
          <p className="text-muted-foreground">
            This pass uses your new preferences. Each result shows a priority and a reason. The sample scan does not use
            today’s scan allowance.
          </p>
          <Button disabled={busy} onClick={() => run("/api/scan", { mode: "sample" })}>
            {busy ? "Scanning…" : "Scan sample inbox"}
          </Button>
        </section>
      ) : null}

      {step === "review" ? (
        <section className="flex flex-col gap-4">
          <h1 className="text-4xl">Correct anything that looks wrong</h1>
          <p className="text-muted-foreground">
            Every item has one-tap corrections. “This was actually important” and mute buttons update your preferences
            immediately.
          </p>
          <LogList compact />
          <Button
            disabled={busy}
            onClick={async () => {
              const next = await run("/api/onboarding", { action: "complete" });
              if (next) router.push("/home");
            }}
          >
            These look right — go to my desk
          </Button>
        </section>
      ) : null}
    </div>
  );
}

function ChipRow({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <Button
            key={option}
            type="button"
            size="sm"
            variant={on ? "default" : "outline"}
            onClick={() => onChange(on ? selected.filter((item) => item !== option) : [...selected, option])}
          >
            {option}
          </Button>
        );
      })}
    </div>
  );
}
