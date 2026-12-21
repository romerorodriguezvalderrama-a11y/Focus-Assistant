import { cookies } from "next/headers";
import { Suspense } from "react";
import { Welcome } from "@/components/focus/welcome";
import { LandingPage } from "@/components/landing/landing-page";
import { isHostedRuntime } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/session";

export default function HomePage() {
  if (!isHostedRuntime()) {
    return <Welcome />;
  }
  return (
    <Suspense fallback={<LandingPage />}>
      <HostedHome />
    </Suspense>
  );
}

async function HostedHome() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (session) {
    return <Welcome />;
  }
  return <LandingPage />;
}
