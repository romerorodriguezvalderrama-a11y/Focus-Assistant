export type PlanId = "free" | "plus" | "premium" | "super";
export type Priority = "high" | "medium" | "low";
export type PreferenceKind =
  | "important_sender"
  | "mute_sender"
  | "important_topic"
  | "mute_topic"
  | "note";

export type SourceKind = "email" | "google_account";

export type Profile = {
  plan: PlanId;
  displayName: string;
  email: string;
  privacyAckAt: string | null;
  onboardedAt: string | null;
  onboardingStep: string;
  timezone: string;
  digestEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
};

export type Source = {
  id: string;
  kind: SourceKind;
  provider: string;
  accountLabel: string;
  accountEmail: string;
  status: string;
  sample: boolean;
};

export type Preference = {
  id: string;
  kind: PreferenceKind;
  value: string;
  origin: string;
  createdAt: string;
};

export type LogItem = {
  id: string;
  scanId: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  priority: Priority;
  reason: string;
  correctedPriority: Priority | null;
  correction: string | null;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type Usage = {
  day: string;
  scans: number;
  chats: number;
  logChecks: number;
  scansLimit: number;
  chatsLimit: number;
  logChecksLimit: number | null;
  logCheckWindow: "day" | "week" | "unlimited";
  scansRemaining: number;
  chatsRemaining: number;
  logChecksRemaining: number | null;
  logChecksUnlimited: boolean;
};

export type LogCheckMatch = {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  priority: Priority;
  reason: string;
  receivedAt: string;
};

export type LogCheck = {
  id: string;
  query: string;
  intent: string;
  matchCount: number;
  matches: LogCheckMatch[];
  watchKind: PreferenceKind | null;
  watchValue: string | null;
  promotedAt: string | null;
  createdAt: string;
  summary: string;
};

export type AppState = {
  viewer: { name: string; email: string; simulated: boolean };
  profile: Profile;
  sources: Source[];
  preferences: Preference[];
  log: LogItem[];
  chat: ChatMessage[];
  logChecks: LogCheck[];
  lastLogCheck: LogCheck | null;
  usage: Usage;
  capabilities: {
    gmailLive: boolean;
    model: "local" | "openai" | "anthropic";
    ads: boolean;
    emailLimit: number;
    googleLimit: number;
    retentionLabel: string;
    scanWindow: string;
    quietHoursEditable: boolean;
    digestLabel: string;
    logCheckLabel: string;
  };
  gate: {
    canScan: boolean;
    scanBlockedReason: string | null;
    inQuietHours: boolean;
    logClearedNote: string | null;
  };
  digest: {
    title: string;
    body: string;
    highCount: number;
  } | null;
};
