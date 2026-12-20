import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { allowLocalPglite, databaseConfigured, isHostedRuntime, resolveDatabaseUrl } from "./env";
import { postgresPoolConfig } from "./pg-config";

const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<LocalDb>;
  dbSchema?: Promise<void>;
};

type QueryResult<T> = { rows: T[] };
type LocalDb = {
  query: <T>(text: string, params?: unknown[]) => Promise<QueryResult<T>>;
  exec: (text: string) => Promise<unknown>;
  transaction: <T>(fn: (tx: LocalDb) => Promise<T>) => Promise<T>;
  close: () => Promise<void>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseConfigured()) {
    await ensurePostgresSchema();
    return (await postgresPool().query(text, params)).rows as T[];
  }

  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  if (!allowLocalPglite()) {
    if (building) return [];
    throw new Error(
      isHostedRuntime()
        ? "DATABASE_URL is not set. Add a hosted Postgres connection string in the Vercel project settings."
        : "DATABASE_URL is not set.",
    );
  }

  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

function postgresPool(): pg.Pool {
  cache.dbPool ??= new pg.Pool(postgresPoolConfig(resolveDatabaseUrl(), isHostedRuntime()));
  return cache.dbPool;
}

async function ensurePostgresSchema(): Promise<void> {
  cache.dbSchema ??= migratePostgres().catch((error: unknown) => {
    cache.dbSchema = undefined;
    throw error;
  });
  await cache.dbSchema;
}

async function migratePostgres(): Promise<void> {
  const client = await postgresPool().connect();
  try {
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name),
    );
    for (const file of (await migrationFiles()).filter((name) => !done.has(name))) {
      const migration = await readFile(path.join(process.cwd(), "migrations", file), "utf8");
      await client.query("begin");
      try {
        await client.query(migration);
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    client.release();
  }
}

async function startLocal(): Promise<LocalDb> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite") as unknown as LocalDb;
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name),
    );
    for (const file of (await migrationFiles()).filter((name) => !done.has(name))) {
      const migration = await readFile(path.join(process.cwd(), "migrations", file), "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

async function migrationFiles(): Promise<string[]> {
  return (await readdir(path.join(process.cwd(), "migrations")).catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
}
