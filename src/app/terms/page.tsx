import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function TermsPage() {
  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <p className="text-sm tracking-wide text-primary uppercase">Hermes Help</p>
      <h1 className="text-4xl">Terms of Service</h1>
      <p className="text-lg text-muted-foreground">
        This is a placeholder Terms of Service for Hermes Help. It is published so visitors and Google OAuth review can
        open a public terms page before the full legal text is finalized.
      </p>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Using Hermes Help</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Hermes Help helps you sort email and notifications. You choose what matters, review Tartarus, and can disconnect
          Gmail or delete stored Hermes Help data from Settings. Hermes Help never asks for your mail password.
        </p>
      </section>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Placeholder notice</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          These terms are a temporary public page for Hermes Help. They will be replaced with the finalized Terms of
          Service. Continued use of the preview means you understand this page is not the final legal agreement.
        </p>
      </section>
      <div className="flex flex-wrap gap-2">
        <Link href="/privacy">
          <Button>Privacy Policy</Button>
        </Link>
        <Link href="/">
          <Button variant="outline">Back to Hermes Help</Button>
        </Link>
      </div>
    </article>
  );
}
