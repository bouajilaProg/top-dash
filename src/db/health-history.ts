import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "./client";
import { healthSamples } from "./schema";
import { HISTORY_RETENTION_MS, summarizeAvailability, type AvailabilityHours } from "@/lib/availability";
import type { HealthResult } from "@/lib/health-check";

export async function recordHealthResult(appId: string, result: HealthResult) {
  const database = await db();
  await database.insert(healthSamples).values({ id: crypto.randomUUID(), appId, ...result })
    .onConflictDoNothing({ target: [healthSamples.appId, healthSamples.checkedAt] });
  await database.delete(healthSamples).where(lt(healthSamples.checkedAt, Date.now() - HISTORY_RETENTION_MS));
}

export async function getAvailabilityHistory(appId: string, hours: AvailabilityHours, now = Date.now()) {
  const database = await db();
  const samples = await database.select({ ok: healthSamples.ok, status: healthSamples.status, checkedAt: healthSamples.checkedAt })
    .from(healthSamples).where(and(eq(healthSamples.appId, appId), gte(healthSamples.checkedAt, now - hours * 3600000)));
  return summarizeAvailability(samples, hours, now);
}
