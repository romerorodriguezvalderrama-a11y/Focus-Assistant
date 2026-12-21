import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

loadEnvFile(".env");
loadEnvFile(".env.local");

const url = migrationUrl();
const files = (await readdir("migrations").catch(() => []))
  .filter((f) => f.endsWith(".sql"))
  .sort();
if (url === "" || files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}

const client = new pg.Client(clientConfig(url));
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set(
    (await client.query("select name from schema_migrations")).rows.map((r) => r.name),
  );
  for (const file of files.filter((f) => !done.has(f))) {
    await client.query("begin");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  await client.end();
}

function migrationUrl() {
  return (
    trim(process.env.DATABASE_URL_UNPOOLED) ||
    trim(process.env.POSTGRES_URL_NON_POOLING) ||
    trim(process.env.POSTGRES_URL_UNPOOLED) ||
    trim(process.env.DATABASE_URL) ||
    trim(process.env.POSTGRES_URL) ||
    trim(process.env.POSTGRES_PRISMA_URL) ||
    ""
  );
}

function clientConfig(connectionString) {
  const normalized = withHostedSsl(connectionString);
  const local = isLocalHost(normalized);
  const sslmode = sslMode(normalized);
  const disableSsl = local || sslmode === "disable";
  return {
    connectionString: stripSslParams(normalized),
    ssl: disableSsl ? undefined : { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "0" },
  };
}

function stripSslParams(connectionString) {
  try {
    const parsed = new URL(connectionString);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("ssl");
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

function withHostedSsl(connectionString) {
  if (!connectionString || isLocalHost(connectionString)) return connectionString;
  try {
    const parsed = new URL(connectionString);
    if (!parsed.searchParams.get("sslmode")) parsed.searchParams.set("sslmode", "require");
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

function isLocalHost(connectionString) {
  try {
    const host = new URL(connectionString).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "";
  } catch {
    return false;
  }
}

function sslMode(connectionString) {
  try {
    return new URL(connectionString).searchParams.get("sslmode")?.toLowerCase() ?? "";
  } catch {
    return "";
  }
}

function trim(value) {
  return typeof value === "string" ? value.trim() : "";
}

function loadEnvFile(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    if (process.env[key]) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}
