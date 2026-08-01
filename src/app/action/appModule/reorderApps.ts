"use server";

import { z } from "zod";
import { type App } from "@/static/MockData";
import { readApps, writeApps } from "./shared";

const reorderSchema = z.array(
  z.object({
    id: z.string().min(1),
    position: z.number().int().min(0),
  })
);

export async function reorderApps(
  reorderedApps: App[]
): Promise<{ success: boolean; error?: string }> {
  const parseResult = reorderSchema.safeParse(
    reorderedApps.map((a) => ({ id: a.id, position: a.position }))
  );

  if (!parseResult.success) {
    return { success: false, error: "Invalid reorder data" };
  }

  const apps = await readApps();

  for (const { id, position } of parseResult.data) {
    const app = apps.find((a) => a.id === id);
    if (app) {
      app.position = position;
    }
  }

  await writeApps(apps);
  return { success: true };
}
