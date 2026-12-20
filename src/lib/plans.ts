import type { PlanId } from "./types";

export type PlanLimits = {
  id: PlanId;
  name: string;
  price: string;
  scansPerDay: number;
  chatsPerDay: number;
  logChecksPerDay: number | null;
  emailSources: number;
  googleSources: number;
  ads: boolean;
  retention: "daily" | "workweek" | "monthly" | "halfyear";
  scansWeekdaysOnly: boolean;
  quietHoursEditable: boolean;
  digest: string;
};

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: {
    id: "free",
    name: "Free",
    price: "$0",
    scansPerDay: 2,
    chatsPerDay: 15,
    logChecksPerDay: 3,
    emailSources: 1,
    googleSources: 0,
    ads: true,
    retention: "daily",
    scansWeekdaysOnly: false,
    quietHoursEditable: false,
    digest: "One short daily summary of high-priority mail",
  },
  plus: {
    id: "plus",
    name: "Plus",
    price: "$7–9/mo",
    scansPerDay: 12,
    chatsPerDay: 60,
    logChecksPerDay: 15,
    emailSources: 1,
    googleSources: 1,
    ads: false,
    retention: "workweek",
    scansWeekdaysOnly: true,
    quietHoursEditable: true,
    digest: "Morning and end-of-day summaries on weekdays",
  },
  premium: {
    id: "premium",
    name: "Premium",
    price: "$14–18/mo",
    scansPerDay: 48,
    chatsPerDay: 200,
    logChecksPerDay: null,
    emailSources: 2,
    googleSources: 1,
    ads: false,
    retention: "monthly",
    scansWeekdaysOnly: false,
    quietHoursEditable: true,
    digest: "Full daily digests and quiet-hour controls",
  },
  super: {
    id: "super",
    name: "Super",
    price: "$25–30/mo",
    scansPerDay: 96,
    chatsPerDay: 400,
    logChecksPerDay: null,
    emailSources: 4,
    googleSources: 3,
    ads: false,
    retention: "halfyear",
    scansWeekdaysOnly: false,
    quietHoursEditable: true,
    digest: "Full digests with advanced scheduling",
  },
};

export const MATRIX_ROWS: { feature: string; free: string; plus: string; premium: string; super: string }[] = [
  { feature: "Ads", free: "Light, non-intrusive ads", plus: "None", premium: "None", super: "None" },
  {
    feature: "Sources / Accounts",
    free: "1 email account (Gmail)",
    plus: "1 email + 1 Google account",
    premium: "Email + Google account + phone number",
    super: "Multiple emails + multiple Google accounts + phone",
  },
  {
    feature: "Security level",
    free: "Standard",
    plus: "Standard + basic extra controls",
    premium: "Enhanced (stronger encryption, better session controls, optional enforced 2FA)",
    super: "Highest (all Premium controls + audit logs, advanced recovery, priority security)",
  },
  {
    feature: "Processing style",
    free: "On-demand only",
    plus: "On-demand only",
    premium: "Automatic + on-demand",
    super: "Automatic + on-demand",
  },
  {
    feature: "Usage limits",
    free: "Heavily limited (1–2 scans/day)",
    plus: "Less limited / right on the cusp (high but finite daily cap)",
    premium: "Unlimited",
    super: "Unlimited",
  },
  {
    feature: "On-demand log checks",
    free: "3 per day",
    plus: "15 per day",
    premium: "Unlimited",
    super: "Unlimited",
  },
  {
    feature: "Log history",
    free: "Daily only (clears every day)",
    plus: "Work week (Mon–Fri logged; cleared Saturday; no usage Sunday)",
    premium: "Monthly (cleared at start of each month)",
    super: "6 months to 1 year",
  },
  { feature: "Speed", free: "Standard", plus: "Standard", premium: "Normal / decent", super: "2–4× faster" },
  {
    feature: "Conversation with assistant",
    free: "Basic / limited",
    plus: "Cusp (fuller than Free, still capped)",
    premium: "Full + smarter learning",
    super: "Full + highest quality AI",
  },
  {
    feature: "Digests & quiet hours",
    free: "Basic / limited",
    plus: "Cusp (better than Free, not full)",
    premium: "Full",
    super: "Full + advanced scheduling",
  },
  {
    feature: "Personalization / learning",
    free: "Basic",
    plus: "Good",
    premium: "Strong",
    super: "Highest",
  },
  {
    feature: "Efficiency extras",
    free: "—",
    plus: "—",
    premium: "Solid prioritization",
    super: "Best accuracy, fewer misses, smarter batching",
  },
  { feature: "Support", free: "Community", plus: "Standard", premium: "Priority", super: "Highest priority" },
];

export function isPlanId(value: string): value is PlanId {
  return value === "free" || value === "plus" || value === "premium" || value === "super";
}

export function planLabel(plan: PlanId): string {
  return PLAN_LIMITS[plan].name;
}

export function logCheckQuotaLabel(plan: PlanId): string {
  const limit = PLAN_LIMITS[plan].logChecksPerDay;
  return limit === null ? "Unlimited on-demand log checks" : `${limit} on-demand log checks per day`;
}

export function retentionLabel(plan: PlanId): string {
  const retention = PLAN_LIMITS[plan].retention;
  if (retention === "daily") return "Free log clears every day.";
  if (retention === "workweek") return "Plus keeps Monday–Friday and clears the log on Saturday.";
  if (retention === "monthly") return "Premium keeps the current month of log history.";
  return "Super keeps about six months of log history.";
}
