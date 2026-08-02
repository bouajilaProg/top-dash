"use server";

import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { toApp } from "@/db/apps";
import { requireUser } from "@/lib/auth";

export async function getApps() {
  if (!(await requireUser())) return [];

  const database = await db();
  const rows = await database.select().from(apps).orderBy(asc(apps.position));
  return rows.map(toApp);
}
