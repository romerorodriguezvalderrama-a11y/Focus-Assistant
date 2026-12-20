import { decryptSecret, encryptSecret } from "./crypto";
import { sql } from "./db";
import { googleOAuthConfigured } from "./env";
import { refreshGoogleAccessToken } from "./google-oauth";
import { sampleEmail, sampleGoogleAccount, type InboxMessage } from "./sample-inbox";

export function gmailConfigured(): boolean {
  return googleOAuthConfigured();
}

export async function loadInbox(ownerKey: string, sourceId: string, kind: "email" | "google_account"): Promise<{
  messages: InboxMessage[];
  sample: boolean;
}> {
  const rows = await sql<{
    sample: boolean;
    encrypted_access_token: string | null;
    encrypted_refresh_token: string | null;
    token_expires_at: string | Date | null;
    kind: string;
  }>(
    `select sample, encrypted_access_token, encrypted_refresh_token, token_expires_at, kind
     from sources where id = $1 and owner_key = $2 and status = 'connected'`,
    [sourceId, ownerKey],
  );
  const source = rows[0];
  if (!source) return { messages: [], sample: true };
  if (source.sample || !source.encrypted_access_token || !gmailConfigured()) {
    return {
      messages: kind === "google_account" ? sampleGoogleAccount() : sampleEmail(),
      sample: true,
    };
  }

  const token = await currentAccessToken(sourceId, ownerKey, source);
  if (!token) {
    return { messages: sampleEmail(), sample: true };
  }
  const list = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=15&q=in:inbox",
    {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!list.ok) {
    return { messages: sampleEmail(), sample: true };
  }
  const listed = (await list.json()) as { messages?: { id: string }[] };
  const ids = (listed.messages ?? []).slice(0, 15);
  const messages: InboxMessage[] = [];
  for (const item of ids) {
    const detail = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(item.id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      {
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!detail.ok) continue;
    const body = (await detail.json()) as {
      id: string;
      snippet?: string;
      internalDate?: string;
      payload?: { headers?: { name: string; value: string }[] };
    };
    const headers = body.payload?.headers ?? [];
    const from = header(headers, "From");
    messages.push({
      externalId: body.id,
      fromName: from.replace(/<[^>]+>/, "").trim() || from,
      fromEmail: extractEmail(from),
      subject: header(headers, "Subject") || "(no subject)",
      snippet: (body.snippet ?? "").slice(0, 280),
      receivedAt: body.internalDate
        ? new Date(Number(body.internalDate)).toISOString()
        : new Date().toISOString(),
      sourceKind: "email",
    });
  }
  return { messages, sample: false };
}

async function currentAccessToken(
  sourceId: string,
  ownerKey: string,
  source: {
    encrypted_access_token: string | null;
    encrypted_refresh_token: string | null;
    token_expires_at: string | Date | null;
  },
): Promise<string | null> {
  const expiresAt = source.token_expires_at ? new Date(source.token_expires_at).getTime() : 0;
  const stillValid = source.encrypted_access_token && (!expiresAt || expiresAt - 60_000 > Date.now());
  if (stillValid && source.encrypted_access_token) {
    return decryptSecret(source.encrypted_access_token);
  }
  if (!source.encrypted_refresh_token) {
    return source.encrypted_access_token ? decryptSecret(source.encrypted_access_token) : null;
  }
  try {
    const refreshed = await refreshGoogleAccessToken(await decryptSecret(source.encrypted_refresh_token));
    await sql(
      `update sources
       set encrypted_access_token = $3, token_expires_at = $4
       where id = $1 and owner_key = $2`,
      [sourceId, ownerKey, await encryptSecret(refreshed.accessToken), refreshed.expiresAt?.toISOString() ?? null],
    );
    return refreshed.accessToken;
  } catch {
    return source.encrypted_access_token ? decryptSecret(source.encrypted_access_token) : null;
  }
}

function header(headers: { name: string; value: string }[], name: string): string {
  return headers.find((item) => item.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function extractEmail(from: string): string {
  const match = from.match(/<([^>]+)>/);
  return (match?.[1] ?? from).trim().slice(0, 180);
}
