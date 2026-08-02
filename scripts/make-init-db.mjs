import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { copyFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = join(root, "data", "init-template.db");
const outputPath = join(root, "db-seed", "dashmyb.db");

rmSync(templatePath, { force: true });

const client = createClient({ url: `file:${templatePath}` });
const db = drizzle(client);

await migrate(db, {
  migrationsFolder: join(root, "src", "db", "migrations"),
});

const seed = JSON.parse(
  readFileSync(join(root, "src", "app", "data", "apps.json"), "utf-8")
);

for (const app of seed) {
  await client.execute({
    sql: `INSERT INTO apps (id, name, icon_type, icon_url, icon_name, url, position, bg_color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      app.id,
      app.name,
      app.icon.type,
      app.icon.type === "icon" ? null : app.icon.url,
      app.icon.type === "icon" ? app.icon.name : null,
      app.url,
      app.position ?? 0,
      app.bgColor ?? null,
      Date.now(),
    ],
  });
}

await client.execute("DELETE FROM settings");
await client.execute("DELETE FROM sessions");
await client.execute("DELETE FROM users");

const outputDir = dirname(outputPath);
await import("node:fs").then(({ mkdirSync }) => mkdirSync(outputDir, { recursive: true }));
copyFileSync(templatePath, outputPath);
rmSync(templatePath, { force: true });

const { rows } = await client.execute(
  `SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM apps) AS apps, (SELECT COUNT(*) FROM settings) AS settings, (SELECT COUNT(*) FROM __drizzle_migrations) AS migrations`
);
console.log(`Wrote ${outputPath}:`, rows[0]);
