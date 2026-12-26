import { createClient, type Config } from "@libsql/client";
import { migrate } from "drizzle-orm/libsql/migrator";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { mkdirSync } from "fs";
import { dirname, join } from "path";
import * as schema from "./schema";
import { seedApps } from "./seed";

export type Db = LibSQLDatabase<typeof schema>;

const DEFAULT_PATH = join(process.cwd(), "data", "dashmyb.db");

function databaseConfig(): Config {
  const value = process.env.DATABASE_URL?.trim();
  const url = !value ? `file:${DEFAULT_PATH}`
    : /^(file|libsql|https?|wss?):/.test(value) ? value
    : `file:${value}`;
  const username = process.env.DATABASE_USERNAME;
  const password = process.env.DATABASE_PASSWORD;
  if (!username && !password) return { url };

  if (!username || username.includes(":") || !password || !value || !/^https?:/.test(value)) {
    throw new Error("Database Basic authentication requires an HTTP(S) DATABASE_URL, DATABASE_USERNAME, and DATABASE_PASSWORD");
  }

  const endpoint = new URL(url);
  if (endpoint.username || endpoint.password) {
    throw new Error("Set the database credentials separately from DATABASE_URL");
  }
  const authorization = `Basic ${Buffer.from(`${username}:${password}`, "utf8").toString("base64")}`;
  return {
    url,
    fetch(request: Request) {
      if (new URL(request.url).origin !== endpoint.origin) {
        throw new Error("Unexpected libSQL request origin");
      }
      const headers = new Headers(request.headers);
      headers.set("Authorization", authorization);
      return fetch(request, { headers, redirect: "error", cache: "no-store" });
    },
  };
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
    const config = databaseConfig();
    ensureDir(config.url);
    _db = drizzle(createClient(config), { schema });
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
