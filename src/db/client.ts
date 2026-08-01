import { createClient } from "@libsql/client";
import { migrate } from "drizzle-orm/libsql/migrator";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { mkdirSync } from "fs";
import { dirname, join } from "path";
import * as schema from "./schema";
import { seedApps } from "./seed";

export type Db = LibSQLDatabase<typeof schema>;

const DEFAULT_PATH = join(process.cwd(), "data", "dashmyb.db");

function resolveUrl(): string {
  const fromEnv = process.env.DATABASE_URL;
  if (fromEnv && fromEnv.trim()) {
    const value = fromEnv.trim();
    if (/^(file|http|wss):/.test(value)) return value;
    return `file:${value}`;
  }
  return `file:${DEFAULT_PATH}`;
}

function ensureDir(url: string): void {
  if (!url.startsWith("file:")) return;
  const path = url.slice("file:".length);
  if (path.startsWith(":memory:")) return;
  const clean = path.split("?")[0];
  try {
    mkdirSync(dirname(clean), { recursive: true });
  } catch {
    /* ignore */
  }
}

let _db: Db | null = null;

export function getDb(): Db {
  if (!_db) {
    const url = resolveUrl();
    ensureDir(url);
    _db = drizzle(createClient({ url }), { schema });
  }
  return _db;
}

let _migrations: Promise<void> | null = null;

export function runMigrations(): Promise<void> {
  if (!_migrations) {
    _migrations = migrate(getDb(), {
      migrationsFolder: join(process.cwd(), "src", "db", "migrations"),
    })
      .then(() => seedApps(getDb()))
      .catch((err) => {
        _migrations = null;
        throw err;
      });
  }
  return _migrations;
}

export async function db(): Promise<Db> {
  await runMigrations();
  return getDb();
}
