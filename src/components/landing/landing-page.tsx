import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MATRIX_ROWS, PLAN_LIMITS } from "@/lib/plans";

const STEPS = [
  {
    title: "Tell Hermes what matters",
    body: "Hermes never runs off guessing on his own. Link your inbox and tell him who, what, and which topics deserve your attention.",
  },
  {
    title: "He sorts at winged speed",
    body: "Priority messages rise straight to the top while everything else gets sent to Tartarus.",
  },
  {
    title: "Check the log anytime — and refine as you go",
    body: "Nothing is ever lost. Tartarus logs every filtered message in case you want to check back, and Hermes continuously adapts as your needs change.",
  },
];

const FEATURES = [
  {
    title: "You set the standard:",
    body: "Hermes follows your lead, not random guesses — you decide what's worthy of breaking through.",
  },
  {
    title: "The Tartarus Log:",
    body: "Banished doesn't mean deleted. Every filtered email and notification is neatly logged so nothing important ever slips through the cracks.",
  },
  {
    title: "Adapts to your mortal life:",
    body: "Priorities change. Update your preferences anytime and Hermes adjusts right alongside you.",
  },
  {
    title: "Signal at winged speed:",
    body: "Urgent messages and VIPs reach you immediately without the clutter.",
  },
];

const PLAN_ORDER = ["free", "plus", "premium", "super"] as const;

export function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-border/80 bg-card/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="font-heading text-xl tracking-tight">
            Hermes Help
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/privacy" className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline">
              Terms of Service
            </Link>
            <a href="/enter">
              <Button size="sm">Summon Hermes</Button>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-10 sm:py-16">
        <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <p className="text-sm tracking-wide text-primary uppercase">Hermes Help</p>
            <h1 className="text-4xl leading-tight sm:text-6xl">{"Even the gods didn't read every message. Neither should you."}</h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              Hermes Help brings winged speed to what matters and sends the noise straight to Tartarus. Sort your emails
              and notifications automatically so only the messages worth your time get through.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/enter">
                <Button size="lg">Summon Hermes</Button>
              </a>
              <Link href="/privacy">
                <Button size="lg" variant="outline">
                  Privacy Policy
                </Button>
              </Link>
            </div>
          </div>
          <aside className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
            <p className="text-sm tracking-wide text-primary uppercase">Tartarus</p>
            <h2 className="mt-2 text-3xl">The noise has somewhere to go.</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Priority mail stays close. Everything else is logged in Tartarus so you can check it later without letting it
              run the day.
            </p>
          </aside>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <h2 className="text-4xl leading-tight">{"Modern inboxes weren't built for mortals."}</h2>
          <p className="text-lg leading-8 text-muted-foreground">
            {"Promo blasts, endless pings, and actually important emails all scream for the exact same attention. You shouldn't have to dig through 90 distractions to find the 3 messages that matter."}
          </p>
        </section>

        <section className="flex flex-col gap-6">
          <h2 className="text-4xl">How it works</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
                <p className="text-sm text-primary">Step {index + 1}</p>
                <h3 className="mt-2 text-2xl">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-6">
          <h2 className="text-4xl">What you get</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
                <h3 className="text-2xl">{feature.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{feature.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="max-w-2xl">
            <h2 className="text-4xl">Simple pricing, zero chaos.</h2>
            <p className="mt-3 text-muted-foreground">
              Free includes 5 Tartarus checks a week. Plus includes 20. Premium and Super are unlimited. Automatic
              monitoring of known rules runs on every plan and does not use that quota.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {PLAN_ORDER.map((id) => {
              const plan = PLAN_LIMITS[id];
              const checks =
                plan.logChecksLimit === null ? "Unlimited Tartarus checks" : `${plan.logChecksLimit} Tartarus checks/week`;
              return (
                <article key={id} className="flex flex-col gap-3 rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
                  <div>
                    <h3 className="text-2xl">{plan.name}</h3>
                    <p className="text-sm text-muted-foreground">{plan.price}</p>
                  </div>
                  <p className="text-sm">{checks}</p>
                  <p className="text-sm text-muted-foreground">Automatic monitoring for known rules.</p>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto rounded-3xl bg-card ring-1 ring-foreground/10 md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-3 font-medium">Feature</th>
                  <th className="px-4 py-3 font-medium">Free</th>
                  <th className="px-4 py-3 font-medium">Plus ({PLAN_LIMITS.plus.price})</th>
                  <th className="px-4 py-3 font-medium">Premium ({PLAN_LIMITS.premium.price})</th>
                  <th className="px-4 py-3 font-medium">Super ({PLAN_LIMITS.super.price})</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX_ROWS.map((row) => (
                  <tr key={row.feature} className="border-b border-border/70 align-top">
                    <th className="px-4 py-3 font-medium">{row.feature}</th>
                    <td className="px-4 py-3 text-muted-foreground">{row.free}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.plus}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.premium}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.super}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 md:hidden">
            {MATRIX_ROWS.map((row) => (
              <article key={row.feature} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
                <h3 className="text-lg">{row.feature}</h3>
                <dl className="mt-2 grid gap-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Free</dt>
                    <dd>{row.free}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Plus</dt>
                    <dd>{row.plus}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Premium</dt>
                    <dd>{row.premium}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Super</dt>
                    <dd>{row.super}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-card px-6 py-10 text-center ring-1 ring-foreground/10">
          <h2 className="text-4xl">Ready to quiet the noise?</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-muted-foreground">
            Put the messenger god on guard duty — on your terms.
          </p>
          <a href="/enter" className="mt-6 inline-flex">
            <Button size="lg">Summon Hermes</Button>
          </a>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-card/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Hermes Help</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            <Link href="/terms" className="underline underline-offset-2">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
