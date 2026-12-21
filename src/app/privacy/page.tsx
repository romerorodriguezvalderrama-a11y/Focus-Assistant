import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <p className="text-sm tracking-wide text-primary uppercase">Hermes Help</p>
      <h1 className="text-4xl">Privacy Policy</h1>
      <p className="text-lg text-muted-foreground">
        Hermes Help is built so you can see what it touches, review what it filed, and leave whenever you want.
      </p>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">What is accessed</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          When you connect Gmail and start a scan, Hermes Help reads message sender, subject, time, and a short preview.
          It does not ask for your Gmail password. Access tokens, when a live connection exists, are encrypted before they
          are stored.
        </p>
      </section>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">What is kept in Tartarus</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Filtered items are kept in Tartarus, not deleted. A low-priority label does not remove mail from Gmail and does
          not hide the item from you. Free keeps Tartarus for the current day. Plus keeps the work week and clears it on
          Saturday.
        </p>
      </section>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Review and correction</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Every Tartarus item can be marked important or muted. Corrections update your preference store immediately, and
          the next scan uses them. You can also change preferences in chat.
        </p>
      </section>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-2xl">Disconnect and delete</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Settings can disconnect a source, which drops stored tokens for that account. Delete removes Hermes Help data
          for your signed-in viewer: sources, preferences, chat, usage, and Tartarus. Mail in Gmail stays where it is.
        </p>
      </section>
      <div className="flex flex-wrap gap-2">
        <Link href="/terms">
          <Button variant="outline">Terms of Service</Button>
        </Link>
        <Link href="/">
          <Button>Back to Hermes Help</Button>
        </Link>
      </div>
    </article>
  );
}
