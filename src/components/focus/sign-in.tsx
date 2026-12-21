"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { AuthStatus } from "@/lib/auth-status";

export function SignInPanel({
  auth,
  notice,
}: {
  auth: AuthStatus;
  notice?: string | null;
}) {
  if (auth.setupRequired) {
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-6">
        <p className="text-sm tracking-wide text-primary uppercase">Deployment is live</p>
        <h1 className="text-4xl leading-tight">Finish setup, then sign in with Google</h1>
        <p className="text-lg text-muted-foreground">
          This copy of Hermes Help is running. Add the remaining environment variables in Vercel, then reload this
          page. Visitors will not see a broken sign-in error while those values are missing.
        </p>
        <ol className="flex flex-col gap-3 text-sm leading-6">
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            1. Attach hosted Postgres and set <code>DATABASE_URL</code>
            {auth.missing.includes("DATABASE_URL") ? " — still needed" : " — ready"}.
          </li>
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            2. Create a Google OAuth client and add <code>GOOGLE_CLIENT_ID</code> and{" "}
            <code>GOOGLE_CLIENT_SECRET</code>
            {auth.missing.includes("GOOGLE_CLIENT_ID") ? " — still needed" : " — ready"}.
          </li>
          <li className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            3. In Google Cloud Console, set the authorized redirect URI to:
            <p className="mt-2 break-all font-medium text-foreground">{auth.callbackUrl}</p>
          </li>
        </ol>
        <p className="text-sm text-muted-foreground">
          Optional but recommended: set <code>AUTH_SECRET</code> to a long random string, and <code>APP_URL</code> to{" "}
          {auth.origin}. After saving the variables, redeploy if Vercel asks you to.
        </p>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline underline-offset-2">
            Terms of Service
          </Link>
          <Link href="/" className="underline underline-offset-2">
            Back to Hermes Help
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-5 py-8">
      <p className="text-sm tracking-wide text-primary uppercase">Email triage, on your terms</p>
      <h1 className="text-4xl leading-tight">Sign in to open your desk</h1>
      <p className="text-lg text-muted-foreground">
        Hermes Help uses your Google account to keep each person’s scans, Tartarus, and preferences separate. Gmail is
        only requested later, and only if you choose to connect a mailbox.
      </p>
      {notice ? <p className="rounded-2xl bg-accent px-4 py-3 text-sm">{notice}</p> : null}
      <div className="flex flex-col gap-2">
        <a href="/api/auth/google?intent=signin&returnTo=/">
          <Button size="lg" className="w-full sm:w-auto">
            Continue with Google
          </Button>
        </a>
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline underline-offset-2">
            Terms of Service
          </Link>
        </div>
      </div>
    </section>
  );
}

export function authNotice(code: string | null): string | null {
  if (code === "denied") return "Google sign-in was cancelled. You can try again when you are ready.";
  if (code === "invalid") return "That sign-in link expired. Start again with Continue with Google.";
  if (code === "failed") return "Google sign-in did not finish. Check the OAuth client settings and try again.";
  if (code === "signin") return "Sign in first, then connect Gmail.";
  return null;
}
