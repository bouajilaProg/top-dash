"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { settings } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function getSetting(key: string): Promise<string | null> {
  if (!(await requireUser())) return null;

  const database = await db();
  const [row] = await database
    .select()
    .from(settings)
    .where(eq(settings.key, key));

  return row?.value ?? null;
}
