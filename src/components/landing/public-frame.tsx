import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-border/80 bg-card/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="font-heading text-xl tracking-tight">
            Hermes Help
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/privacy" className="text-muted-foreground hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-muted-foreground hover:text-foreground">
              Terms of Service
            </Link>
            <a href="/enter">
              <Button size="sm">Summon Hermes</Button>
            </a>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8">{children}</main>
      <footer className="border-t border-border/80 bg-card/80">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap gap-4 px-4 py-5 text-sm text-muted-foreground">
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline underline-offset-2">
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
}
