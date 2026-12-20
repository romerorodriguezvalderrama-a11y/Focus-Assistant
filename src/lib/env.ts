function trim(value: string | undefined): string {
  return value?.trim() ?? "";
}

export function isHostedRuntime(): boolean {
  return trim(process.env.VERCEL) !== "" || trim(process.env.CURSOR_APP_ID) !== "";
}

export function isLocalDevRuntime(): boolean {
  return !isHostedRuntime() && process.env.NODE_ENV !== "production";
}

export function googleOAuthConfigured(): boolean {
  return trim(process.env.GOOGLE_CLIENT_ID) !== "" && trim(process.env.GOOGLE_CLIENT_SECRET) !== "";
}

export function googleClientId(): string {
  return trim(process.env.GOOGLE_CLIENT_ID);
}

export function googleClientSecret(): string {
  return trim(process.env.GOOGLE_CLIENT_SECRET);
}

export function explicitAuthSecret(): string {
  return trim(process.env.AUTH_SECRET);
}

export function appUrlOverride(): string {
  return trim(process.env.APP_URL).replace(/\/$/, "");
}

export function resolveDatabaseUrl(): string {
  return (
    trim(process.env.DATABASE_URL) ||
    trim(process.env.POSTGRES_URL) ||
    trim(process.env.POSTGRES_PRISMA_URL) ||
    trim(process.env.POSTGRES_URL_NO_SSL)
  );
}

export function resolveMigrationDatabaseUrl(): string {
  return (
    trim(process.env.DATABASE_URL_UNPOOLED) ||
    trim(process.env.POSTGRES_URL_NON_POOLING) ||
    trim(process.env.POSTGRES_URL_UNPOOLED) ||
    resolveDatabaseUrl()
  );
}

export function databaseConfigured(): boolean {
  return resolveDatabaseUrl() !== "";
}

export function allowLocalPglite(): boolean {
  return !databaseConfigured() && !isHostedRuntime();
}
