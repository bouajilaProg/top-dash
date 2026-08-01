"use server";

import { readApps, writeApps } from "./shared";

export async function compactApps(): Promise<{ success: boolean }> {
  const apps = await readApps();
  apps
    .slice()
    .sort((a, b) => a.position - b.position)
    .forEach((app, i) => {
      app.position = i;
    });
  await writeApps(apps);
  return { success: true };
}
