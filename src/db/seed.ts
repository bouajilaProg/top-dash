import { promises as fs } from "fs";
import { join } from "path";
import type { App } from "@/static/MockData";
import { toAppRow } from "./apps";
import type { Db } from "./client";
import { apps } from "./schema";

export const APPS_SEED_PATH = join(process.cwd(), "src", "app", "data", "apps.json");

export async function seedApps(database: Db): Promise<void> {
  if ((await database.$count(apps)) > 0) return;

  let seed: App[];
  try {
    seed = JSON.parse(await fs.readFile(APPS_SEED_PATH, "utf-8")) as App[];
  } catch {
    return;
  }

  if (seed.length === 0) return;

  await database.insert(apps).values(seed.map(toAppRow));
}
