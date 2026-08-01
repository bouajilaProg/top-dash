"use server";

import { db } from "@/db/client";
import { settings } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function setSetting(
  key: string,
  value: string
): Promise<{ success: boolean }> {
  if (!(await requireUser())) {
    return { success: false };
  }

  const database = await db();
  await database
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value },
    });

  return { success: true };
}
