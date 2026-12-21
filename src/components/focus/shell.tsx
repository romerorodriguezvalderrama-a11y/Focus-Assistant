"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Inbox, MessageCircle, ScanSearch, Settings, Shield } from "lucide-react";
import { FocusProvider, useFocus } from "./provider";
import { PublicFrame } from "@/components/landing/public-frame";
import { authNotice, SignInPanel } from "./sign-in";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/home", label: "Scan", icon: ScanSearch },
  { href: "/log", label: "Tartarus", icon: Inbox },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppFrame({ children }: { children: React.ReactNode }) {
  return (
    <FocusProvider>
      <FrameBody>{children}</FrameBody>
    </FocusProvider>
  );
}

function FrameBody({ children }: { children: React.ReactNode }) {
  const { auth, state, loading, error } = useFocus();
  const pathname = usePathname();
  const router = useRouter();
  const requireOnboarding = !["/", "/landing", "/onboarding", "/plans", "/privacy", "/terms", "/setup"].includes(pathname);
  const publicPage = ["/", "/landing", "/privacy", "/terms", "/setup"].includes(pathname);
  const needsSignIn = Boolean(auth && !auth.canUseApp);
  const marketingPreview = pathname === "/landing";
  const publicSignedOut = needsSignIn && publicPage;

  useEffect(() => {
    if (!state || !requireOnboarding) return;
    if (!state.profile.onboardedAt && pathname !== "/onboarding") {
      router.replace(state.profile.privacyAckAt ? "/onboarding" : "/");
    }
  }, [state, requireOnboarding, pathname, router]);

  const showNav = Boolean(state?.profile.onboardedAt) && pathname !== "/" && pathname !== "/onboarding";
  const planLabel =
    state?.profile.plan === "super"
      ? "Super"
      : state?.profile.plan === "premium"
        ? "Premium"
        : state?.profile.plan === "plus"
          ? "Plus"
          : "Free";

  if (marketingPreview || publicSignedOut || (pathname === "/" && !auth?.canUseApp)) {
    if (pathname === "/" || pathname === "/landing") {
      return <>{children}</>;
    }
    return <PublicFrame>{children}</PublicFrame>;
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-border/80 bg-card/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href={state?.profile.onboardedAt ? "/home" : "/"} className="flex items-baseline gap-2">
            <span className="font-heading text-xl tracking-tight">Hermes Help</span>
            {state ? <Badge variant="secondary">{planLabel}</Badge> : null}
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/privacy" className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground hover:bg-muted">
              <Shield className="size-3.5" />
              Privacy
            </Link>
            <Link href="/plans">
              <Button variant="outline" size="sm">
                Plans
              </Button>
            </Link>
            {auth?.signedIn && !auth.simulated ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
                  window.location.reload();
                }}
              >
                Sign out
              </Button>
            ) : null}
          </div>
        </div>
        {showNav ? (
          <nav className="mx-auto hidden w-full max-w-5xl gap-1 px-4 pb-3 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  pathname === item.href ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      {state?.sources.some((source) => source.sample) ? (
        <div className="border-b border-border/70 bg-accent/60">
          <p className="mx-auto max-w-5xl px-4 py-2 text-sm text-accent-foreground">
            Sample data is on. Gmail is not reading a live mailbox yet, so scans use a sample inbox you can correct.
          </p>
        </div>
      ) : null}

      {error ? (
        <div className="border-b border-destructive/20 bg-destructive/10">
          <p className="mx-auto max-w-5xl px-4 py-2 text-sm text-destructive">{error}</p>
        </div>
      ) : null}

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 pb-24 md:pb-8">
        {loading ? <p className="text-muted-foreground">Opening your desk…</p> : null}
        {!loading && needsSignIn && !publicPage && auth ? (
          <Suspense fallback={<SignInPanel auth={auth} />}>
            <SignedOutPanel auth={auth} />
          </Suspense>
        ) : null}
        {!loading && !needsSignIn && !state ? (
          <div className="flex flex-col gap-3 py-10">
            <h1 className="text-3xl">Hermes Help could not open</h1>
            <p className="text-muted-foreground">{error ?? "Reload the page and try again."}</p>
          </div>
        ) : null}
        {needsSignIn && !publicPage ? null : children}
      </main>

      {state?.capabilities.ads && state.profile.onboardedAt ? (
        <div className="border-t border-border bg-card">
          <p className="mx-auto max-w-5xl px-4 py-2 text-center text-xs text-muted-foreground">
            Sponsor note · Free stays free with a quiet line like this.{" "}
            <Link href="/plans" className="underline underline-offset-2">
              Plus removes it
            </Link>
            .
          </p>
        </div>
      ) : null}

      {showNav ? (
        <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 backdrop-blur md:hidden">
          <div className="grid grid-cols-4">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-1 py-2 text-xs ${active ? "text-primary" : "text-muted-foreground"}`}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
}

function SignedOutPanel({ auth }: { auth: NonNullable<ReturnType<typeof useFocus>["auth"]> }) {
  const params = useSearchParams();
  return <SignInPanel auth={auth} notice={authNotice(params.get("auth"))} />;
}
