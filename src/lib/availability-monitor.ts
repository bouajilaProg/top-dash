import { isNotNull, or } from "drizzle-orm";
import { healthConfigKey, toApp } from "@/db/apps";
import { db } from "@/db/client";
import { checkAndRecordHealth } from "@/db/health-history";
import { apps } from "@/db/schema";
import { healthCheckIntervalMs, healthChecksSchema } from "./health-check";

const discoveryIntervalMs = 1000;
const server = globalThis as typeof globalThis & { topDashAvailabilityMonitorStarted?: boolean };

export function startAvailabilityMonitor() {
  if (server.topDashAvailabilityMonitorStarted) return;
  server.topDashAvailabilityMonitorStarted = true;
  const schedule = new Map<string, { configKey: string; dueAt: number }>();

  async function scan() {
    try {
      const rows = await (await db()).select().from(apps)
        .where(or(isNotNull(apps.healthCheckUrl), isNotNull(apps.healthChecks)));
      const enabled = new Set<string>();
      for (const row of rows) {
        const parsed = healthChecksSchema.safeParse(toApp(row).healthChecks);
        if (!parsed.success) continue;
        enabled.add(row.id);
        const configKey = healthConfigKey(row);
        const previous = schedule.get(row.id);
        if (previous?.configKey === configKey && Date.now() < previous.dueAt) continue;

        const checks = parsed.data;
        const entry = { configKey, dueAt: Infinity };
        schedule.set(row.id, entry);
        void checkAndRecordHealth(row, checks).then((result) => {
          entry.dueAt = result.checkedAt + healthCheckIntervalMs(checks);
        }).catch((error: unknown) => {
          entry.dueAt = Date.now() + discoveryIntervalMs;
          console.error(`Could not record availability for app ${row.id}`, error);
        });
      }
      for (const id of schedule.keys()) {
        if (!enabled.has(id)) schedule.delete(id);
      }
    } catch (error) {
      console.error("Could not load apps for availability monitoring", error);
    } finally {
      setTimeout(() => void scan(), discoveryIntervalMs).unref();
    }
  }

  void scan();
}
