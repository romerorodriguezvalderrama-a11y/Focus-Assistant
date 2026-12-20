import type { PoolConfig } from "pg";

function hostnameOf(connectionString: string): string {
  try {
    return new URL(connectionString).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function sslModeOf(connectionString: string): string {
  try {
    return new URL(connectionString).searchParams.get("sslmode")?.toLowerCase() ?? "";
  } catch {
    return "";
  }
}

export function isLocalDatabaseHost(connectionString: string): boolean {
  const host = hostnameOf(connectionString);
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "";
}

export function withHostedSsl(connectionString: string): string {
  if (!connectionString || isLocalDatabaseHost(connectionString)) return connectionString;
  try {
    const url = new URL(connectionString);
    if (!url.searchParams.get("sslmode")) {
      url.searchParams.set("sslmode", "require");
    }
    return url.toString();
  } catch {
    return connectionString;
  }
}

export function postgresPoolConfig(connectionString: string, serverless: boolean): PoolConfig {
  const ssl = sslOption(connectionString);
  return {
    connectionString: stripSslParams(withHostedSsl(connectionString)),
    max: serverless ? 1 : 5,
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: serverless,
    ssl,
  };
}

export function postgresClientConfig(connectionString: string): PoolConfig {
  return {
    connectionString: stripSslParams(withHostedSsl(connectionString)),
    ssl: sslOption(connectionString),
  };
}

function sslOption(connectionString: string): PoolConfig["ssl"] {
  const normalized = withHostedSsl(connectionString);
  const sslmode = sslModeOf(normalized);
  const local = isLocalDatabaseHost(normalized);
  if (local || sslmode === "disable") return undefined;
  return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "0" };
}

function stripSslParams(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    url.searchParams.delete("sslmode");
    url.searchParams.delete("ssl");
    return url.toString();
  } catch {
    return connectionString;
  }
}
