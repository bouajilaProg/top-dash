import { promises as fs } from "fs";
import { join } from "path";
import { type App } from "@/static/MockData";

export const DATA_PATH = join(process.cwd(), "src", "app", "data", "apps.json");

export async function writeApps(apps: App[]): Promise<void> {
  await fs.writeFile(DATA_PATH, JSON.stringify(apps, null, 2), "utf-8");
}

export async function readApps(): Promise<App[]> {
  const data = await fs.readFile(DATA_PATH, "utf-8");
  return JSON.parse(data) as App[];
}
