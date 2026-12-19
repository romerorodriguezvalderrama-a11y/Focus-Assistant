import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { sql } from "./db";

const KEY_NAME = "token_encryption_key";

async function encryptionKey(): Promise<Buffer> {
  const existing = await sql<{ value: string }>(
    "select value from app_secrets where name = $1",
    [KEY_NAME],
  );
  if (existing[0]?.value) {
    return Buffer.from(existing[0].value, "base64");
  }
  const generated = randomBytes(32).toString("base64");
  await sql(
    "insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing",
    [KEY_NAME, generated],
  );
  const stored = await sql<{ value: string }>(
    "select value from app_secrets where name = $1",
    [KEY_NAME],
  );
  return Buffer.from(stored[0].value, "base64");
}

export async function encryptSecret(plain: string): Promise<string> {
  const key = await encryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export async function decryptSecret(payload: string): Promise<string> {
  const key = await encryptionKey();
  const buf = Buffer.from(payload, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}
