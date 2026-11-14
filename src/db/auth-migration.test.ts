import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import { expect, it } from "vitest";

it("upgrades an existing account without losing its password or dashboard data", async () => {
  const folder = await mkdtemp(join(tmpdir(), "topdash-migration-"));
  const client = createClient({ url: "file::memory:" });
  const database = drizzle(client);
  try {
    await mkdir(join(folder, "meta"));
    const migrations = join(process.cwd(), "src/db/migrations");
    const journal = JSON.parse(await readFile(join(migrations, "meta/_journal.json"), "utf8"));
    await writeFile(join(folder, "meta/_journal.json"), JSON.stringify({ ...journal, entries: journal.entries.slice(0, 1) }));
    const original = journal.entries[0].tag + ".sql";
    await writeFile(join(folder, original), await readFile(join(migrations, original)));
    await migrate(database, { migrationsFolder: folder });
    const hash = await bcrypt.hash("existing-password", 4);
    await client.execute({ sql: "INSERT INTO users (id, name, password_hash, created_at) VALUES ('legacy', 'My Admin', ?, 1000)", args: [hash] });
    await client.execute("INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES ('old-token', 'legacy', 1000, 9999999999999)");
    await client.execute("INSERT INTO apps (id, name, icon_type, icon_name, url, position, created_at) VALUES ('legacy-app', 'Legacy App', 'icon', 'Globe', 'https://example.com', 0, 1000)");
    await client.execute("INSERT INTO settings (key, value) VALUES ('theme', 'dark')");
    await client.execute("PRAGMA foreign_keys=ON");
    await migrate(database, { migrationsFolder: migrations });
    const user = (await client.execute("SELECT * FROM users")).rows[0];
    expect(user).toMatchObject({ id: "legacy", username: "My Admin", email: "legacy@topdash.invalid", password_hash: "" });
    const account = (await client.execute("SELECT * FROM accounts")).rows[0];
    expect(account).toMatchObject({ user_id: "legacy", provider_id: "credential" });
    expect(await bcrypt.compare("existing-password", String(account.password))).toBe(true);
    expect((await client.execute("SELECT * FROM sessions")).rows).toHaveLength(0);
    expect((await client.execute("SELECT * FROM apps")).rows[0]).toMatchObject({ id: "legacy-app", health_check_url: null, health_check_method: "GET", health_check_interval: 60 });
    expect((await client.execute("SELECT * FROM settings")).rows[0]).toMatchObject({ key: "theme", value: "dark" });
    await migrate(database, { migrationsFolder: migrations });
    expect((await client.execute("SELECT * FROM accounts")).rows).toHaveLength(1);
  } finally {
    client.close();
    await rm(folder, { recursive: true, force: true });
  }
});
