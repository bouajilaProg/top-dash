import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "./client";
import { healthConfigKey, type AppRow } from "./apps";
import { apps, healthSamples } from "./schema";
import { HISTORY_RETENTION_MS, summarizeAvailability, type AvailabilityHours } from "@/lib/availability";
import { checkAppHealth } from "@/lib/check-app-health";
import type { HealthCheck, HealthResult } from "@/lib/health-check";

const sampleResult = { ok: healthSamples.ok, status: healthSamples.status, checkedAt: healthSamples.checkedAt };

export async function recordHealthResult(appId: string, result: HealthResult, config?: AppRow) {
  const database = await db();
  const currentConfig = config && and(
    eq(apps.createdAt, config.createdAt),
    sql`${apps.healthChecks} is ${config.healthChecks}`,
    sql`${apps.healthCheckUrl} is ${config.healthCheckUrl}`,
    eq(apps.healthCheckMethod, config.healthCheckMethod),
    eq(apps.healthCheckInterval, config.healthCheckInterval),
  );
  // Only record a probe if its app and configuration still exist after the request finishes.
  await database.insert(healthSamples).select(
    database.select({
      id: sql<string>`${crypto.randomUUID()}`.as("id"),
      appId: apps.id,
      ok: sql<boolean>`${Number(result.ok)}`.as("ok"),
      status: sql<number | null>`${result.status}`.as("status"),
      checkedAt: sql<number>`${result.checkedAt}`.as("checked_at"),
      configKey: sql<string | null>`${config ? healthConfigKey(config) : null}`.as("config_key"),
    }).from(apps).where(and(eq(apps.id, appId), currentConfig)),
  )
    .onConflictDoNothing({ target: [healthSamples.appId, healthSamples.checkedAt] });
  await database.delete(healthSamples).where(lt(healthSamples.checkedAt, Date.now() - HISTORY_RETENTION_MS));
}

export async function checkAndRecordHealth(app: AppRow, checks: HealthCheck[]): Promise<HealthResult> {
  const result = await checkAppHealth(app.id, checks);
  await recordHealthResult(app.id, result, app);
  return result;
}

export async function getLatestHealthResult(app: AppRow): Promise<HealthResult | null> {
  const [sample] = await (await db()).select(sampleResult).from(healthSamples)
    .where(and(eq(healthSamples.appId, app.id), eq(healthSamples.configKey, healthConfigKey(app))))
    .orderBy(desc(healthSamples.checkedAt)).limit(1);
  return sample ?? null;
}

export async function getAvailabilityHistory(appId: string, hours: AvailabilityHours, now = Date.now()) {
  const database = await db();
  const samples = await database.select(sampleResult)
    .from(healthSamples).where(and(eq(healthSamples.appId, appId), gte(healthSamples.checkedAt, now - hours * 3600000)));
  const history = summarizeAvailability(samples, hours, now);
  if (history.total > 0) return history;

  const [olderSample] = await database.select({ id: healthSamples.id }).from(healthSamples).where(and(
    eq(healthSamples.appId, appId),
    gte(healthSamples.checkedAt, now - HISTORY_RETENTION_MS),
    lt(healthSamples.checkedAt, history.from),
  )).limit(1);
  return { ...history, hasHistory: Boolean(olderSample) };
}
