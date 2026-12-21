export type InboxMessage = {
  externalId: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  sourceKind: "email" | "google_account";
};

export function sampleEmail(now = new Date()): InboxMessage[] {
  const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString();
  return [
    {
      externalId: "sample-email-1",
      fromName: "Maya Chen",
      fromEmail: "maya@northline.studio",
      subject: "Sign-off needed on Friday launch notes",
      snippet: "Can you confirm the launch notes before 4pm? Legal wants the customer line locked.",
      receivedAt: at(1),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-2",
      fromName: "Harbor & Co",
      fromEmail: "contracts@harborandco.com",
      subject: "Contract revision — can we talk tomorrow?",
      snippet: "We marked two clauses. A short call tomorrow would keep the start date.",
      receivedAt: at(2),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-3",
      fromName: "People Ops",
      fromEmail: "people@northline.studio",
      subject: "Interview panel moved to 3pm",
      snippet: "The candidate asked to move. Please join the 3pm panel if you are free.",
      receivedAt: at(3),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-4",
      fromName: "Northline Bank",
      fromEmail: "alerts@northlinebank.example",
      subject: "Unusual sign-in on your account",
      snippet: "We noticed a sign-in from a new device. If this was not you, review it now.",
      receivedAt: at(4),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-5",
      fromName: "Jules Okonkwo",
      fromEmail: "jules@northline.studio",
      subject: "Quick question on the pricing page",
      snippet: "Should Plus stay at the cusp cap, or do we show the daily number on the card?",
      receivedAt: at(5),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-6",
      fromName: "The Morning Brief",
      fromEmail: "brief@morningbrief.example",
      subject: "This week in product: five launches",
      snippet: "Your Thursday digest of launches, funding notes, and one long read.",
      receivedAt: at(6),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-7",
      fromName: "LinkedIn",
      fromEmail: "notifications@linkedin.example",
      subject: "You appeared in 12 searches",
      snippet: "See who looked at your profile this week.",
      receivedAt: at(7),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-8",
      fromName: "Receipts",
      fromEmail: "receipts@shop.example",
      subject: "Your receipt from Corner Market",
      snippet: "Thanks for your order. Total $18.40. No action needed.",
      receivedAt: at(8),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-9",
      fromName: "Promo Desk",
      fromEmail: "offers@annualsale.example",
      subject: "50% off annual plans ends tonight",
      snippet: "A limited offer on software you already passed on last month.",
      receivedAt: at(9),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-10",
      fromName: "Standup Bot",
      fromEmail: "standup@northline.studio",
      subject: "Notes from standup (no action)",
      snippet: "Design is on track. Engineering shipped the Tartarus filters. Nothing blocked.",
      receivedAt: at(10),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-11",
      fromName: "Riley Adeyemi",
      fromEmail: "riley@home.example",
      subject: "Dinner Sunday?",
      snippet: "Are you free Sunday evening? I can cook if you bring the bread.",
      receivedAt: at(11),
      sourceKind: "email",
    },
    {
      externalId: "sample-email-12",
      fromName: "Finance",
      fromEmail: "finance@northline.studio",
      subject: "Q4 forecast — numbers due end of day",
      snippet: "Please send your forecast line today. Leadership reviews it tomorrow morning.",
      receivedAt: at(12),
      sourceKind: "email",
    },
  ];
}

export function sampleGoogleAccount(now = new Date()): InboxMessage[] {
  const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString();
  return [
    {
      externalId: "sample-google-1",
      fromName: "Google Calendar",
      fromEmail: "calendar-notification@google.example",
      subject: "Client review starts in 30 minutes",
      snippet: "Harbor & Co review is on your calendar at the top of the hour.",
      receivedAt: at(1),
      sourceKind: "google_account",
    },
    {
      externalId: "sample-google-2",
      fromName: "Google Drive",
      fromEmail: "drive-shares@google.example",
      subject: "Maya shared “Launch notes v4”",
      snippet: "Maya Chen shared a document and asked you to comment before the review.",
      receivedAt: at(3),
      sourceKind: "google_account",
    },
    {
      externalId: "sample-google-3",
      fromName: "Google",
      fromEmail: "noreply@google.example",
      subject: "Your weekly account activity",
      snippet: "A summary of sign-ins and storage. No action unless something looks unfamiliar.",
      receivedAt: at(20),
      sourceKind: "google_account",
    },
  ];
}
