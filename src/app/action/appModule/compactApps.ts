"use server";

import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function compactApps(): Promise<{ success: boolean }> {
  if (!(await requireUser())) {
    return { success: false };
  }

  const database = await db();
  const rows = await database.select().from(apps).orderBy(asc(apps.position));

  for (let i = 0; i < rows.length; i++) {
    await database
      .update(apps)
      .set({ position: i })
      .where(eq(apps.id, rows[i].id));
  }

  return { success: true };
}
