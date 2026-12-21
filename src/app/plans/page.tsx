"use client";

import { useFocus } from "@/components/focus/provider";
import { Button } from "@/components/ui/button";
import { MATRIX_ROWS } from "@/lib/plans";

export default function PlansPage() {
  return <PlansScreen />;
}

function PlansScreen() {
  const { state, busy, run } = useFocus();
  if (!state) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-4xl">Plans</h1>
        <p className="mt-2 text-muted-foreground">Sign in to compare plans and switch tiers.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-2xl">
        <h1 className="text-4xl">Plans</h1>
        <p className="mt-2 text-muted-foreground">
          Free has 5 on-demand Tartarus checks per week. Plus has 20 per week. Premium and Super are unlimited. Automatic
          monitoring of saved rules runs on every scan and does not use that quota. Plan switches in this preview are not
          charged.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <PlanCard
          name="Free"
          price="$0"
          detail="1–2 scans a day, Gmail only, daily Tartarus, 5 on-demand checks a week, automatic monitoring of saved rules."
          current={state.profile.plan === "free"}
          action={
            state.profile.plan === "free" ? null : (
              <Button variant="outline" disabled={busy} onClick={() => run("/api/plan", { plan: "free" })}>
                Use Free
              </Button>
            )
          }
        />
        <PlanCard
          name="Plus"
          price="$7–9/mo"
          detail="1 email + 1 Google account, cusp limits, work-week Tartarus, 20 on-demand checks a week, automatic monitoring of saved rules."
          current={state.profile.plan === "plus"}
          action={
            state.profile.plan === "plus" ? null : (
              <Button disabled={busy} onClick={() => run("/api/plan", { plan: "plus" })}>
                Switch to Plus
              </Button>
            )
          }
        />
        <PlanCard
          name="Premium"
          price="$14–18/mo"
          detail="Unlimited on-demand Tartarus checks, automatic monitoring of saved rules, and a monthly Tartarus."
          current={state.profile.plan === "premium"}
          action={
            state.profile.plan === "premium" ? null : (
              <Button disabled={busy} onClick={() => run("/api/plan", { plan: "premium" })}>
                Switch to Premium
              </Button>
            )
          }
        />
        <PlanCard
          name="Super"
          price="$25–30/mo"
          detail="Unlimited on-demand Tartarus checks, automatic monitoring of saved rules, longer history, and faster scans."
          current={state.profile.plan === "super"}
          action={
            state.profile.plan === "super" ? null : (
              <Button disabled={busy} onClick={() => run("/api/plan", { plan: "super" })}>
                Switch to Super
              </Button>
            )
          }
        />
      </div>

      <div className="hidden overflow-x-auto rounded-3xl bg-card ring-1 ring-foreground/10 md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-3 font-medium">Feature</th>
              <th className="px-4 py-3 font-medium">Free</th>
              <th className="px-4 py-3 font-medium">Plus ($7–9/mo)</th>
              <th className="px-4 py-3 font-medium">Premium ($14–18/mo)</th>
              <th className="px-4 py-3 font-medium">Super ($25–30/mo)</th>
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
            <h2 className="text-lg">{row.feature}</h2>
            <dl className="mt-2 grid gap-2 text-sm">
              <div><dt className="text-muted-foreground">Free</dt><dd>{row.free}</dd></div>
              <div><dt className="text-muted-foreground">Plus</dt><dd>{row.plus}</dd></div>
              <div><dt className="text-muted-foreground">Premium</dt><dd>{row.premium}</dd></div>
              <div><dt className="text-muted-foreground">Super</dt><dd>{row.super}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}

function PlanCard({
  name,
  price,
  detail,
  current,
  action,
}: {
  name: string;
  price: string;
  detail: string;
  current: boolean;
  action?: React.ReactNode;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <div>
        <h2 className="text-2xl">{name}</h2>
        <p className="text-sm text-muted-foreground">{price}</p>
      </div>
      <p className="text-sm">{detail}</p>
      {current ? <p className="text-sm text-primary">Current plan</p> : action}
      {!current && !action ? <p className="text-sm text-muted-foreground">Not in this version</p> : null}
    </article>
  );
}
