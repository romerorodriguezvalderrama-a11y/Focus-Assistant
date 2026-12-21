"use client";

import { SignInPanel } from "@/components/focus/sign-in";
import { useFocus } from "@/components/focus/provider";

export default function SetupPage() {
  const { auth, loading } = useFocus();
  if (loading || !auth) return <p className="text-muted-foreground">Checking setup…</p>;
  return <SignInPanel auth={auth} />;
}
