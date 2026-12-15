import { createHash } from "node:crypto";
import type { App } from "@/static/MockData";
import type { HealthCheck } from "@/lib/health-check";
import { apps } from "./schema";

export type AppRow = typeof apps.$inferSelect;
export type NewAppRow = typeof apps.$inferInsert;

export function healthConfigKey(row: AppRow): string {
  return createHash("sha256")
    .update(JSON.stringify([row.healthChecks, row.healthCheckUrl, row.healthCheckMethod, row.healthCheckInterval]))
    .digest("hex");
}

export function toApp(row: AppRow): App {
  let icon: App["icon"];
  if (row.iconType === "image" || row.iconType === "favicon") {
    icon = { type: row.iconType, url: row.iconUrl ?? "" };
  } else if (row.iconName) {
    icon = { type: "icon", name: row.iconName };
  } else {
    icon = { type: "favicon", url: "" };
  }

  let healthChecks: HealthCheck[] | undefined;
  if (row.healthChecks) {
    try {
      const parsed = JSON.parse(row.healthChecks);
      if (Array.isArray(parsed) && parsed.length > 0) {
        healthChecks = parsed;
      }
    } catch {
      /* ignore */
    }
  }

  if (!healthChecks && row.healthCheckUrl) {
    healthChecks = [
      {
        url: row.healthCheckUrl,
        method: row.healthCheckMethod === "POST" ? ("POST" as const) : ("GET" as const),
        intervalSeconds: row.healthCheckInterval,
      },
    ];
  }

  return {
    id: row.id,
    name: row.name,
    icon,
    url: row.url,
    position: row.position,
    bgColor: row.bgColor ?? undefined,
    healthCheck: healthChecks?.[0],
    healthChecks,
  };
}

export function toAppRow(app: App): NewAppRow {
  const primaryCheck = app.healthChecks?.[0] ?? app.healthCheck;
  const healthChecksJson =
    app.healthChecks && app.healthChecks.length > 0
      ? JSON.stringify(app.healthChecks)
      : primaryCheck
      ? JSON.stringify([primaryCheck])
      : null;

  return {
    id: app.id,
    name: app.name,
    iconType: app.icon.type,
    iconUrl: app.icon.type === "icon" ? null : app.icon.url,
    iconName: app.icon.type === "icon" ? app.icon.name : null,
    url: app.url,
    position: app.position,
    bgColor: app.bgColor ?? null,
    healthCheckUrl: primaryCheck?.url ?? null,
    healthCheckMethod: primaryCheck?.method ?? "GET",
    healthCheckInterval: primaryCheck?.intervalSeconds ?? 60,
    healthChecks: healthChecksJson,
    createdAt: new Date(),
  };
}
