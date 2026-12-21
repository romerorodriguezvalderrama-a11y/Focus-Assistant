"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFocus } from "@/components/focus/provider";
import { Button } from "@/components/ui/button";

export default function WelcomePage() {
  return <Welcome />;
}

function Welcome() {
  const { state, busy, run } = useFocus();
  const router = useRouter();
  if (!state) return null;

  if (state.profile.onboardedAt) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col gap-4 py-8">
        <p className="text-sm text-muted-foreground">Welcome back{state.viewer.name ? `, ${state.viewer.name}` : ""}.</p>
        <h1 className="text-4xl leading-tight sm:text-5xl">Your inbox can wait until you ask.</h1>
        <p className="text-lg text-muted-foreground">
          Run a scan, review Tartarus, and correct anything that was filed wrong. Preferences update on the next pass.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/home">
            <Button size="lg">Open scan</Button>
          </Link>
          <Link href="/privacy">
            <Button size="lg" variant="outline">
              Privacy
            </Button>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto grid max-w-5xl gap-8 py-4 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="flex flex-col gap-5">
        <p className="text-sm tracking-wide text-primary uppercase">Email triage, on your terms</p>
        <h1 className="text-4xl leading-tight sm:text-5xl">See what matters. Leave the rest in Tartarus.</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Focus Assistant reads Gmail only when you start a scan. It labels each message high, medium, or low, explains
          why, and learns from a one-tap correction.
        </p>
        <ol className="grid gap-3 text-sm sm:grid-cols-3">
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">1. Connect Gmail</li>
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">2. Say what matters</li>
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">3. Scan and correct</li>
        </ol>
      </div>
      <aside className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Before the first scan</h2>
        <ul className="mt-4 flex flex-col gap-3 text-sm leading-6 text-muted-foreground">
          <li>We access the Gmail messages you ask us to scan: sender, subject, and a short preview. We do not ask for your mail password.</li>
          <li>Filtered items go to Tartarus, not the trash. Nothing is removed from Gmail.</li>
          <li>You can review and correct any Tartarus item. A correction updates your preferences for the next scan.</li>
          <li>You can disconnect Gmail or delete stored Focus Assistant data from Settings at any time.</li>
        </ul>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            size="lg"
            disabled={busy}
            onClick={async () => {
              const next = state.profile.privacyAckAt ? state : await run("/api/privacy");
              if (next) router.push("/onboarding");
            }}
          >
            I understand — start setup
          </Button>
          <Link href="/privacy" className="text-center text-sm text-muted-foreground underline underline-offset-2">
            Read the full privacy note
          </Link>
        </div>
      </aside>
    </section>
  );
}
