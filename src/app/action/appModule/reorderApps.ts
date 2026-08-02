"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { type App } from "@/static/MockData";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { requireUser } from "@/lib/auth";

const reorderSchema = z.array(
  z.object({
    id: z.string().min(1),
    position: z.number().int().min(0),
  })
);

export async function reorderApps(
  reorderedApps: App[]
): Promise<{ success: boolean; error?: string }> {
  if (!(await requireUser())) {
    return { success: false, error: "Not authenticated" };
  }

  const parseResult = reorderSchema.safeParse(
    reorderedApps.map((a) => ({ id: a.id, position: a.position }))
  );

  if (!parseResult.success) {
    return { success: false, error: "Invalid reorder data" };
  }

  const database = await db();

  for (const { id, position } of parseResult.data) {
    await database
      .update(apps)
      .set({ position })
      .where(eq(apps.id, id));
  }

  return { success: true };
}
