import { classifyMessages, modelMode } from "./classify";
import { encryptSecret } from "./crypto";
import { sql } from "./db";
import { gmailConfigured, loadInbox } from "./gmail";
import { clip, newId } from "./http";
import {
  extractLogCheckQuery,
  isLogCheckRequest,
  matchLogItems,
  parseLogQuery,
  summarizeLogCheck,
} from "./log-check";
import { PLAN_LIMITS, isPlanId, logCheckQuotaLabel, retentionLabel } from "./plans";
import { interpretChat } from "./preferences-chat";
import { inQuietHours, isValidTimeZone, retentionStart, weekBounds, zonedParts } from "./time";
import type {
  AppState,
  ChatMessage,
  LogCheck,
  LogCheckMatch,
  LogItem,
  PlanId,
  Preference,
  PreferenceKind,
  Priority,
  Profile,
  Source,
  SourceKind,
} from "./types";
import type { Viewer } from "./viewer";

type ProfileRow = {
  owner_key: string;
  display_name: string;
  email: string;
  plan: string;
  privacy_ack_at: string | Date | null;
  onboarded_at: string | Date | null;
  onboarding_step: string;
  timezone: string;
  digest_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
};

export async function ensureProfile(viewer: Viewer): Promise<ProfileRow> {
  const existing = await sql<ProfileRow>("select * from profiles where owner_key = $1", [viewer.ownerKey]);
  if (existing[0]) return existing[0];
  await sql(
    `insert into profiles (owner_key, display_name, email)
     values ($1, $2, $3)
     on conflict (owner_key) do nothing`,
    [viewer.ownerKey, viewer.name, viewer.email],
  );
  const created = await sql<ProfileRow>("select * from profiles where owner_key = $1", [viewer.ownerKey]);
  return created[0];
}

export async function getState(viewer: Viewer): Promise<AppState> {
  const profile = await ensureProfile(viewer);
  await applyRetention(profile);
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  const now = new Date();
  const parts = zonedParts(now, profile.timezone);
  const usage = await readUsage(
    viewer.ownerKey,
    parts.day,
    limits.scansPerDay,
    limits.chatsPerDay,
    limits.logChecksLimit,
    limits.logCheckWindow,
    parts.weekday,
  );
  const sources = await listSources(viewer.ownerKey);
  const preferences = await listPreferences(viewer.ownerKey);
  const log = await listLog(viewer.ownerKey);
  const chat = await listChat(viewer.ownerKey);
  const logChecks = await listLogChecks(viewer.ownerKey);
  const quiet = profile.quiet_hours_enabled && inQuietHours(now, profile.timezone, profile.quiet_start, profile.quiet_end);
  const weekendBlocked = limits.scansWeekdaysOnly && (parts.weekday === 0 || parts.weekday === 6);
  let scanBlockedReason: string | null = null;
  if (!profile.privacy_ack_at) scanBlockedReason = "Review the privacy note before scanning.";
  else if (!sources.some((source) => source.kind === "email")) scanBlockedReason = "Connect Gmail before scanning.";
  else if (weekendBlocked) {
    scanBlockedReason =
      parts.weekday === 6
        ? "Plus keeps a work-week Tartarus. Saturday clears it, and scans resume Monday."
        : "Plus has no usage on Sunday. Scans resume Monday.";
  } else if (usage.scansRemaining <= 0) {
    scanBlockedReason = `You have used today’s ${limits.scansPerDay} scans on ${limits.name}.`;
  }

  const high = log.filter((item) => (item.correctedPriority ?? item.priority) === "high");
  const digest =
    profile.digest_enabled && !quiet
      ? {
          title: plan === "plus" && parts.hour >= 16 ? "End of day" : "Today’s focus",
          body:
            high.length === 0
              ? "No high-priority mail in the current Tartarus. Run a scan when you want a fresh pass."
              : `${high.length} item${high.length === 1 ? "" : "s"} look worth your attention.`,
          highCount: high.length,
        }
      : null;

  return {
    viewer: { name: viewer.name, email: viewer.email, simulated: viewer.simulated },
    profile: toProfile(profile),
    sources,
    preferences,
    log,
    chat,
    logChecks,
    lastLogCheck: logChecks[0] ?? null,
    usage,
    capabilities: {
      gmailLive: gmailConfigured(),
      model: modelMode(),
      ads: limits.ads,
      emailLimit: limits.emailSources,
      googleLimit: limits.googleSources,
      retentionLabel: retentionLabel(plan),
      scanWindow: limits.scansWeekdaysOnly ? "Monday–Friday" : "Every day",
      quietHoursEditable: limits.quietHoursEditable,
      digestLabel: limits.digest,
      logCheckLabel: logCheckQuotaLabel(plan),
    },
    gate: {
      canScan: scanBlockedReason === null,
      scanBlockedReason,
      inQuietHours: quiet,
      logClearedNote:
        plan === "plus" && (parts.weekday === 0 || parts.weekday === 6)
          ? "Plus Tartarus clears on Saturday and stays clear on Sunday."
          : plan === "free"
            ? "Free Tartarus keeps today only."
            : plan === "premium"
              ? "Premium Tartarus keeps the current month."
              : plan === "super"
                ? "Super Tartarus keeps about six months."
                : null,
    },
    digest,
  };
}

export async function acknowledgePrivacy(viewer: Viewer) {
  await ensureProfile(viewer);
  await sql(
    "update profiles set privacy_ack_at = now(), onboarding_step = case when onboarding_step = 'privacy' then 'connect' else onboarding_step end, updated_at = now() where owner_key = $1",
    [viewer.ownerKey],
  );
}

export async function setTimezone(viewer: Viewer, timezone: string) {
  if (!isValidTimeZone(timezone)) throw new Error("Choose a valid time zone.");
  await ensureProfile(viewer);
  await sql("update profiles set timezone = $2, updated_at = now() where owner_key = $1", [
    viewer.ownerKey,
    timezone,
  ]);
}

export async function connectSource(viewer: Viewer, kind: SourceKind) {
  const profile = await ensureProfile(viewer);
  if (!profile.privacy_ack_at) throw new Error("Review the privacy note before connecting a source.");
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  const sources = await listSources(viewer.ownerKey);
  if (kind === "email") {
    if (sources.filter((source) => source.kind === "email").length >= limits.emailSources) {
      throw new Error("This plan allows one Gmail account.");
    }
    if (gmailConfigured()) {
      throw new Error("Connect Gmail with Google to authorize mailbox access.");
    }
    await insertSource(viewer, {
      kind: "email",
      provider: "gmail",
      accountLabel: "Sample Gmail",
      accountEmail: viewer.email || "you@example.com",
      sample: true,
    });
  } else {
    if (limits.googleSources < 1) throw new Error("Plus adds one Google account. Free includes Gmail only.");
    if (sources.filter((source) => source.kind === "google_account").length >= limits.googleSources) {
      throw new Error("Plus allows one Google account.");
    }
    await insertSource(viewer, {
      kind: "google_account",
      provider: "google",
      accountLabel: "Sample Google account",
      accountEmail: viewer.email || "you@example.com",
      sample: true,
    });
  }
  if (profile.onboarding_step === "connect" || profile.onboarding_step === "privacy") {
    await sql("update profiles set onboarding_step = 'questions', updated_at = now() where owner_key = $1", [
      viewer.ownerKey,
    ]);
  }
}

export async function connectGmailSource(
  viewer: Viewer,
  tokens: {
    accountEmail: string;
    accessToken: string;
    refreshToken: string | null;
    expiresAt: Date | null;
  },
) {
  const profile = await ensureProfile(viewer);
  if (!profile.privacy_ack_at) throw new Error("Review the privacy note before connecting a source.");
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  const sources = await listSources(viewer.ownerKey);
  if (sources.filter((source) => source.kind === "email").length >= limits.emailSources) {
    throw new Error("This plan allows one Gmail account.");
  }
  await sql(
    `insert into sources (
      id, owner_key, kind, provider, account_label, account_email, sample,
      encrypted_access_token, encrypted_refresh_token, token_expires_at
    ) values ($1,$2,'email','gmail',$3,$4,false,$5,$6,$7)`,
    [
      newId(),
      viewer.ownerKey,
      "Gmail",
      tokens.accountEmail || viewer.email || "you@example.com",
      await encryptSecret(tokens.accessToken),
      tokens.refreshToken ? await encryptSecret(tokens.refreshToken) : null,
      tokens.expiresAt?.toISOString() ?? null,
    ],
  );
  if (profile.onboarding_step === "connect" || profile.onboarding_step === "privacy") {
    await sql("update profiles set onboarding_step = 'questions', updated_at = now() where owner_key = $1", [
      viewer.ownerKey,
    ]);
  }
}

export async function disconnectSource(viewer: Viewer, sourceId: string) {
  await sql(
    `update sources
     set status = 'disconnected', encrypted_refresh_token = null, encrypted_access_token = null, token_expires_at = null
     where id = $1 and owner_key = $2`,
    [sourceId, viewer.ownerKey],
  );
}

export async function saveOnboardingAnswers(
  viewer: Viewer,
  answers: { important: string[]; later: string[]; sender: string; quiet: boolean },
) {
  await ensureProfile(viewer);
  for (const topic of answers.important.slice(0, 6)) {
    await addPreference(viewer.ownerKey, "important_topic", topic, "onboarding");
  }
  for (const topic of answers.later.slice(0, 6)) {
    await addPreference(viewer.ownerKey, "mute_topic", topic, "onboarding");
  }
  if (answers.sender) {
    await addPreference(viewer.ownerKey, "important_sender", answers.sender, "onboarding");
  }
  await sql(
    `update profiles
     set quiet_hours_enabled = $2, onboarding_step = 'scan', updated_at = now()
     where owner_key = $1`,
    [viewer.ownerKey, answers.quiet],
  );
}

export async function runScan(viewer: Viewer, mode: "sample" | "on_demand") {
  const state = await getState(viewer);
  if (!state.gate.canScan && mode !== "sample") throw new Error(state.gate.scanBlockedReason ?? "Scan is not available.");
  if (mode === "sample" && state.profile.onboardedAt) throw new Error("The sample scan is only part of onboarding.");
  if (mode === "sample" && state.log.length > 0 && state.profile.onboardingStep === "review") {
    return getState(viewer);
  }
  const sources = state.sources.filter((source) => source.status === "connected");
  if (sources.length === 0) throw new Error("Connect Gmail before scanning.");

  const scanId = newId();
  await sql(
    "insert into scans (id, owner_key, mode, status, message_count) values ($1, $2, $3, 'running', 0)",
    [scanId, viewer.ownerKey, mode],
  );

  let count = 0;
  for (const source of sources) {
    const inbox = await loadInbox(viewer.ownerKey, source.id, source.kind);
    const classified = await classifyMessages(inbox.messages, state.preferences);
    const byId = new Map(classified.map((item) => [item.externalId, item]));
    for (const message of inbox.messages) {
      const result = byId.get(message.externalId);
      if (!result) continue;
      const existing = await sql<{ id: string; correction: string | null }>(
        "select id, correction from log_items where owner_key = $1 and external_id = $2 limit 1",
        [viewer.ownerKey, message.externalId],
      );
      if (existing[0]) {
        await sql(
          `update log_items
           set scan_id = $3, source_id = $4, from_name = $5, from_email = $6, subject = $7, snippet = $8,
               received_at = $9, priority = $10, reason = $11
           where id = $1 and owner_key = $2`,
          [
            existing[0].id,
            viewer.ownerKey,
            scanId,
            source.id,
            message.fromName.slice(0, 120),
            message.fromEmail.slice(0, 180),
            message.subject.slice(0, 200),
            message.snippet.slice(0, 280),
            message.receivedAt,
            result.priority,
            result.reason.slice(0, 240),
          ],
        );
      } else {
        await sql(
          `insert into log_items (
            id, owner_key, scan_id, source_id, external_id, from_name, from_email, subject, snippet, received_at, priority, reason
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [
            newId(),
            viewer.ownerKey,
            scanId,
            source.id,
            message.externalId,
            message.fromName.slice(0, 120),
            message.fromEmail.slice(0, 180),
            message.subject.slice(0, 200),
            message.snippet.slice(0, 280),
            message.receivedAt,
            result.priority,
            result.reason.slice(0, 240),
          ],
        );
      }
      count += 1;
    }
  }

  await sql(
    `delete from log_items
     where owner_key = $1
       and id not in (
         select distinct on (external_id) id
         from log_items
         where owner_key = $1
         order by external_id, (correction is not null) desc, created_at desc
       )`,
    [viewer.ownerKey],
  );
  await sql("update scans set status = 'done', message_count = $2 where id = $1 and owner_key = $3", [
    scanId,
    count,
    viewer.ownerKey,
  ]);
  if (mode === "on_demand") {
    await bumpUsage(viewer.ownerKey, state.usage.day, "scans");
  }
  await sql(
    "update profiles set onboarding_step = case when onboarded_at is null then 'review' else onboarding_step end, updated_at = now() where owner_key = $1",
    [viewer.ownerKey],
  );
  return getState(viewer);
}

export async function correctLog(
  viewer: Viewer,
  itemId: string,
  action: "important" | "mute_sender" | "mute_topic",
) {
  const rows = await sql<{
    id: string;
    from_email: string;
    subject: string;
  }>("select id, from_email, subject from log_items where id = $1 and owner_key = $2", [itemId, viewer.ownerKey]);
  const item = rows[0];
  if (!item) throw new Error("That Tartarus item is no longer available.");

  if (action === "important") {
    await sql(
      "update log_items set corrected_priority = 'high', correction = 'important' where id = $1 and owner_key = $2",
      [itemId, viewer.ownerKey],
    );
    await addPreference(viewer.ownerKey, "important_sender", item.from_email, "correction");
  } else if (action === "mute_sender") {
    await sql(
      "update log_items set corrected_priority = 'low', correction = 'mute_sender' where id = $1 and owner_key = $2",
      [itemId, viewer.ownerKey],
    );
    await addPreference(viewer.ownerKey, "mute_sender", item.from_email, "correction");
  } else {
    const topic = topicFromSubject(item.subject);
    await sql(
      "update log_items set corrected_priority = 'low', correction = 'mute_topic' where id = $1 and owner_key = $2",
      [itemId, viewer.ownerKey],
    );
    await addPreference(viewer.ownerKey, "mute_topic", topic, "correction");
  }
}

export async function runLogCheck(viewer: Viewer, query: string): Promise<LogCheck> {
  const profile = await ensureProfile(viewer);
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  const parts = zonedParts(new Date(), profile.timezone);
  const day = parts.day;
  const usage = await readUsage(
    viewer.ownerKey,
    day,
    limits.scansPerDay,
    limits.chatsPerDay,
    limits.logChecksLimit,
    limits.logCheckWindow,
    parts.weekday,
  );
  if (!usage.logChecksUnlimited && (usage.logChecksRemaining ?? 0) <= 0) {
    throw new Error(logCheckLimitMessage(limits));
  }
  const text = clip(query, 180);
  if (!text) throw new Error("Say what to look for in Tartarus, such as a sender, topic, or low-priority mail.");
  const log = await listLogForCheck(viewer.ownerKey);
  if (log.length === 0) throw new Error("Run a scan first so there is Tartarus history to check.");

  const parsed = await parseLogQuery(text);
  const matches = matchLogItems(log, parsed);
  const summary = summarizeLogCheck(text, matches, parsed);
  const id = newId();
  await sql(
    `insert into log_checks (id, owner_key, query, intent, match_count, result_json, watch_kind, watch_value)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      viewer.ownerKey,
      text,
      parsed.intent,
      matches.length,
      JSON.stringify(matches),
      parsed.watchKind,
      parsed.watchValue,
    ],
  );
  await bumpUsage(viewer.ownerKey, day, "log_checks");
  return {
    id,
    query: text,
    intent: parsed.intent,
    matchCount: matches.length,
    matches,
    watchKind: parsed.watchKind,
    watchValue: parsed.watchValue,
    promotedAt: null,
    createdAt: new Date().toISOString(),
    summary,
  };
}

export async function promoteLogCheck(viewer: Viewer, checkId: string) {
  const rows = await sql<{
    id: string;
    watch_kind: string | null;
    watch_value: string | null;
    promoted_at: string | Date | null;
  }>("select id, watch_kind, watch_value, promoted_at from log_checks where id = $1 and owner_key = $2", [
    checkId,
    viewer.ownerKey,
  ]);
  const check = rows[0];
  if (!check) throw new Error("That Tartarus check is no longer available.");
  const kind = check.watch_kind === "important_sender" ? "important_sender" : "important_topic";
  const value = clip(check.watch_value, 80);
  if (!value) throw new Error("There is nothing specific to watch from that check.");
  await addPreference(viewer.ownerKey, kind, value, "log_check");
  if (!check.promoted_at) {
    await sql("update log_checks set promoted_at = now() where id = $1 and owner_key = $2", [checkId, viewer.ownerKey]);
  }
}

export async function sendChat(viewer: Viewer, message: string) {
  const profile = await ensureProfile(viewer);
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  const parts = zonedParts(new Date(), profile.timezone);
  const day = parts.day;
  const usage = await readUsage(
    viewer.ownerKey,
    day,
    limits.scansPerDay,
    limits.chatsPerDay,
    limits.logChecksLimit,
    limits.logCheckWindow,
    parts.weekday,
  );
  const text = clip(message, 1000);
  if (!text) throw new Error("Write a preference or a question first.");
  if (isLogCheckRequest(text)) {
    await insertChat(viewer.ownerKey, "user", text);
    try {
      const check = await runLogCheck(viewer, extractLogCheckQuery(text));
      await insertChat(
        viewer.ownerKey,
        "assistant",
        `${check.summary} Open Tartarus to review each match, or watch “${check.watchValue}” automatically from now on.`,
      );
    } catch (error) {
      const reply = error instanceof Error ? error.message : "That Tartarus check did not finish.";
      await insertChat(viewer.ownerKey, "assistant", reply);
      throw error;
    }
    return;
  }
  if (usage.chatsRemaining <= 0) {
    throw new Error(`Chat is capped at ${limits.chatsPerDay} messages today on ${limits.name}.`);
  }
  await insertChat(viewer.ownerKey, "user", text);
  const turn = await interpretChat(text, plan);
  for (const pref of turn.preferences) {
    await addPreference(viewer.ownerKey, pref.kind, pref.value, "chat");
  }
  await insertChat(viewer.ownerKey, "assistant", turn.reply);
  await bumpUsage(viewer.ownerKey, day, "chats");
}

export async function updateSettings(
  viewer: Viewer,
  patch: {
    digestEnabled?: boolean;
    quietHoursEnabled?: boolean;
    quietStart?: string;
    quietEnd?: string;
    timezone?: string;
  },
) {
  const profile = await ensureProfile(viewer);
  const plan = planOf(profile.plan);
  const limits = PLAN_LIMITS[plan];
  let quietStart = profile.quiet_start;
  let quietEnd = profile.quiet_end;
  if (limits.quietHoursEditable) {
    if (patch.quietStart && /^\d{2}:\d{2}$/.test(patch.quietStart)) quietStart = patch.quietStart;
    if (patch.quietEnd && /^\d{2}:\d{2}$/.test(patch.quietEnd)) quietEnd = patch.quietEnd;
  }
  const timezone = patch.timezone && isValidTimeZone(patch.timezone) ? patch.timezone : profile.timezone;
  await sql(
    `update profiles set
      digest_enabled = $2,
      quiet_hours_enabled = $3,
      quiet_start = $4,
      quiet_end = $5,
      timezone = $6,
      updated_at = now()
     where owner_key = $1`,
    [
      viewer.ownerKey,
      patch.digestEnabled ?? profile.digest_enabled,
      patch.quietHoursEnabled ?? profile.quiet_hours_enabled,
      quietStart,
      quietEnd,
      timezone,
    ],
  );
}

export async function setPlan(viewer: Viewer, plan: PlanId) {
  if (!isPlanId(plan)) throw new Error("Choose Free, Plus, Premium, or Super.");
  await ensureProfile(viewer);
  await sql("update profiles set plan = $2, updated_at = now() where owner_key = $1", [viewer.ownerKey, plan]);
  if (plan === "free") {
    await sql(
      "update sources set status = 'disconnected', encrypted_refresh_token = null, encrypted_access_token = null where owner_key = $1 and kind = 'google_account'",
      [viewer.ownerKey],
    );
  }
}

export async function completeOnboarding(viewer: Viewer) {
  await sql(
    "update profiles set onboarded_at = now(), onboarding_step = 'done', updated_at = now() where owner_key = $1",
    [viewer.ownerKey],
  );
  const existing = await sql<{ id: string }>(
    "select id from chat_messages where owner_key = $1 limit 1",
    [viewer.ownerKey],
  );
  if (!existing[0]) {
    await insertChat(
      viewer.ownerKey,
      "assistant",
      "Tell me what to mute or what should always reach you. Corrections in Tartarus update these preferences too.",
    );
  }
}

export async function deleteAllData(viewer: Viewer) {
  const owner = viewer.ownerKey;
  await sql("delete from log_items where owner_key = $1", [owner]);
  await sql("delete from log_checks where owner_key = $1", [owner]);
  await sql("delete from scans where owner_key = $1", [owner]);
  await sql("delete from preferences where owner_key = $1", [owner]);
  await sql("delete from chat_messages where owner_key = $1", [owner]);
  await sql("delete from usage_days where owner_key = $1", [owner]);
  await sql("delete from sources where owner_key = $1", [owner]);
  await sql("delete from profiles where owner_key = $1", [owner]);
}

async function applyRetention(profile: ProfileRow) {
  const plan = planOf(profile.plan);
  const start = retentionStart(plan, new Date(), profile.timezone);
  if (start === "cleared") {
    await sql("delete from log_items where owner_key = $1", [profile.owner_key]);
    return;
  }
  await sql("delete from log_items where owner_key = $1 and created_at < $2", [
    profile.owner_key,
    start.toISOString(),
  ]);
}

async function listSources(ownerKey: string): Promise<Source[]> {
  const rows = await sql<{
    id: string;
    kind: SourceKind;
    provider: string;
    account_label: string;
    account_email: string;
    status: string;
    sample: boolean;
  }>(
    "select id, kind, provider, account_label, account_email, status, sample from sources where owner_key = $1 and status = 'connected' order by created_at",
    [ownerKey],
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    provider: row.provider,
    accountLabel: row.account_label,
    accountEmail: row.account_email,
    status: row.status,
    sample: row.sample,
  }));
}

async function listPreferences(ownerKey: string): Promise<Preference[]> {
  const rows = await sql<{
    id: string;
    kind: PreferenceKind;
    value: string;
    origin: string;
    created_at: string | Date;
  }>(
    "select id, kind, value, origin, created_at from preferences where owner_key = $1 order by created_at desc limit 40",
    [ownerKey],
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    value: row.value,
    origin: row.origin,
    createdAt: iso(row.created_at),
  }));
}

async function listLogForCheck(ownerKey: string): Promise<LogItem[]> {
  const rows = await sql<{
    id: string;
    scan_id: string;
    from_name: string;
    from_email: string;
    subject: string;
    snippet: string;
    received_at: string | Date;
    priority: Priority;
    reason: string;
    corrected_priority: Priority | null;
    correction: string | null;
    created_at: string | Date;
  }>(
    `select id, scan_id, from_name, from_email, subject, snippet, received_at, priority, reason, corrected_priority, correction, created_at
     from log_items where owner_key = $1 order by received_at desc limit 200`,
    [ownerKey],
  );
  return rows.map(toLogItem);
}

async function listLog(ownerKey: string): Promise<LogItem[]> {
  const rows = await sql<{
    id: string;
    scan_id: string;
    from_name: string;
    from_email: string;
    subject: string;
    snippet: string;
    received_at: string | Date;
    priority: Priority;
    reason: string;
    corrected_priority: Priority | null;
    correction: string | null;
    created_at: string | Date;
  }>(
    `select id, scan_id, from_name, from_email, subject, snippet, received_at, priority, reason, corrected_priority, correction, created_at
     from log_items where owner_key = $1 order by received_at desc limit 80`,
    [ownerKey],
  );
  return rows.map(toLogItem);
}

function toLogItem(row: {
  id: string;
  scan_id: string;
  from_name: string;
  from_email: string;
  subject: string;
  snippet: string;
  received_at: string | Date;
  priority: Priority;
  reason: string;
  corrected_priority: Priority | null;
  correction: string | null;
  created_at: string | Date;
}): LogItem {
  return {
    id: row.id,
    scanId: row.scan_id,
    fromName: row.from_name,
    fromEmail: row.from_email,
    subject: row.subject,
    snippet: row.snippet,
    receivedAt: iso(row.received_at),
    priority: row.priority,
    reason: row.reason,
    correctedPriority: row.corrected_priority,
    correction: row.correction,
    createdAt: iso(row.created_at),
  };
}

async function listLogChecks(ownerKey: string): Promise<LogCheck[]> {
  const rows = await sql<{
    id: string;
    query: string;
    intent: string;
    match_count: number;
    result_json: string;
    watch_kind: string | null;
    watch_value: string | null;
    promoted_at: string | Date | null;
    created_at: string | Date;
  }>(
    `select id, query, intent, match_count, result_json, watch_kind, watch_value, promoted_at, created_at
     from log_checks where owner_key = $1 order by created_at desc limit 8`,
    [ownerKey],
  );
  return rows.map((row) => {
    const matches = parseMatches(row.result_json);
    return {
      id: row.id,
      query: row.query,
      intent: row.intent,
      matchCount: row.match_count,
      matches,
      watchKind: row.watch_kind === "important_sender" ? "important_sender" : row.watch_kind === "important_topic" ? "important_topic" : null,
      watchValue: row.watch_value,
      promotedAt: row.promoted_at ? iso(row.promoted_at) : null,
      createdAt: iso(row.created_at),
      summary: summarizeLogCheck(row.query, matches, {
        intent: row.intent === "low" || row.intent === "high" || row.intent === "spam" ? row.intent : "search",
        terms: [],
        watchKind: row.watch_kind === "important_sender" ? "important_sender" : "important_topic",
        watchValue: row.watch_value ?? row.query,
      }),
    };
  });
}

function parseMatches(raw: string): LogCheckMatch[] {
  try {
    const parsed = JSON.parse(raw) as LogCheckMatch[];
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

async function listChat(ownerKey: string): Promise<ChatMessage[]> {
  const rows = await sql<{ id: string; role: "user" | "assistant"; content: string; created_at: string | Date }>(
    "select id, role, content, created_at from chat_messages where owner_key = $1 order by created_at desc limit 40",
    [ownerKey],
  );
  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: iso(row.created_at),
  }));
}

async function readUsage(
  ownerKey: string,
  day: string,
  scansLimit: number,
  chatsLimit: number,
  logChecksLimit: number | null,
  logCheckWindow: "day" | "week" | "unlimited",
  weekday: number,
) {
  const rows = await sql<{ scans: number; chats: number; log_checks: number }>(
    "select scans, chats, log_checks from usage_days where owner_key = $1 and day = $2",
    [ownerKey, day],
  );
  const scans = rows[0]?.scans ?? 0;
  const chats = rows[0]?.chats ?? 0;
  const unlimited = logCheckWindow === "unlimited" || logChecksLimit === null;
  let logChecks = rows[0]?.log_checks ?? 0;
  if (logCheckWindow === "week") {
    const bounds = weekBounds(day, weekday);
    const weekly = await sql<{ n: string }>(
      "select coalesce(sum(log_checks), 0)::text as n from usage_days where owner_key = $1 and day >= $2 and day <= $3",
      [ownerKey, bounds.start, bounds.end],
    );
    logChecks = Number(weekly[0]?.n ?? 0);
  }
  return {
    day,
    scans,
    chats,
    logChecks,
    scansLimit,
    chatsLimit,
    logChecksLimit,
    logCheckWindow,
    scansRemaining: Math.max(0, scansLimit - scans),
    chatsRemaining: Math.max(0, chatsLimit - chats),
    logChecksRemaining: unlimited ? null : Math.max(0, (logChecksLimit ?? 0) - logChecks),
    logChecksUnlimited: unlimited,
  };
}

function logCheckLimitMessage(limits: (typeof PLAN_LIMITS)[keyof typeof PLAN_LIMITS]): string {
  if (limits.logCheckWindow === "week") {
    return `You have used this week’s ${limits.logChecksLimit} on-demand Tartarus checks on ${limits.name}. Automatic rules still run on the next scan.`;
  }
  return `You have used today’s ${limits.logChecksLimit} on-demand Tartarus checks on ${limits.name}. Automatic rules still run on the next scan.`;
}

async function bumpUsage(ownerKey: string, day: string, field: "scans" | "chats" | "log_checks") {
  if (field === "scans") {
    await sql(
      `insert into usage_days (owner_key, day, scans, chats, log_checks)
       values ($1, $2, 1, 0, 0)
       on conflict (owner_key, day) do update set scans = usage_days.scans + 1`,
      [ownerKey, day],
    );
    return;
  }
  if (field === "log_checks") {
    await sql(
      `insert into usage_days (owner_key, day, scans, chats, log_checks)
       values ($1, $2, 0, 0, 1)
       on conflict (owner_key, day) do update set log_checks = usage_days.log_checks + 1`,
      [ownerKey, day],
    );
    return;
  }
  await sql(
    `insert into usage_days (owner_key, day, scans, chats, log_checks)
     values ($1, $2, 0, 1, 0)
     on conflict (owner_key, day) do update set chats = usage_days.chats + 1`,
    [ownerKey, day],
  );
}

async function addPreference(ownerKey: string, kind: PreferenceKind, value: string, origin: string) {
  const clean = clip(value, 80);
  if (!clean) return;
  const existing = await sql<{ id: string }>(
    "select id from preferences where owner_key = $1 and kind = $2 and lower(value) = lower($3) limit 1",
    [ownerKey, kind, clean],
  );
  if (existing[0]) return;
  const count = await sql<{ n: string }>("select count(*)::text as n from preferences where owner_key = $1", [ownerKey]);
  if (Number(count[0]?.n ?? 0) >= 40) return;
  await sql(
    "insert into preferences (id, owner_key, kind, value, origin) values ($1, $2, $3, $4, $5)",
    [newId(), ownerKey, kind, clean, origin],
  );
}

async function insertSource(
  viewer: Viewer,
  source: { kind: SourceKind; provider: string; accountLabel: string; accountEmail: string; sample: boolean },
) {
  await sql(
    `insert into sources (id, owner_key, kind, provider, account_label, account_email, sample)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [newId(), viewer.ownerKey, source.kind, source.provider, source.accountLabel, source.accountEmail, source.sample],
  );
}

async function insertChat(ownerKey: string, role: "user" | "assistant", content: string) {
  await sql("insert into chat_messages (id, owner_key, role, content) values ($1, $2, $3, $4)", [
    newId(),
    ownerKey,
    role,
    content.slice(0, 1000),
  ]);
}

function planOf(value: string): PlanId {
  return isPlanId(value) ? value : "free";
}

function toProfile(row: ProfileRow): Profile {
  return {
    plan: planOf(row.plan),
    displayName: row.display_name,
    email: row.email,
    privacyAckAt: row.privacy_ack_at ? iso(row.privacy_ack_at) : null,
    onboardedAt: row.onboarded_at ? iso(row.onboarded_at) : null,
    onboardingStep: row.onboarding_step,
    timezone: row.timezone,
    digestEnabled: row.digest_enabled,
    quietHoursEnabled: row.quiet_hours_enabled,
    quietStart: row.quiet_start,
    quietEnd: row.quiet_end,
  };
}

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function topicFromSubject(subject: string): string {
  const words = subject
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !["from", "your", "this", "that", "with"].includes(word));
  return (words.slice(0, 3).join(" ") || subject).slice(0, 80);
}
