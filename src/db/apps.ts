import type { App } from "@/static/MockData";
import { apps } from "./schema";

export type AppRow = typeof apps.$inferSelect;
export type NewAppRow = typeof apps.$inferInsert;

export function toApp(row: AppRow): App {
  let icon: App["icon"];
  if (row.iconType === "image" || row.iconType === "favicon") {
    icon = { type: row.iconType, url: row.iconUrl ?? "" };
  } else if (row.iconName) {
    icon = { type: "icon", name: row.iconName };
  } else {
    icon = { type: "favicon", url: "" };
  }

  return {
    id: row.id,
    name: row.name,
    icon,
    url: row.url,
    position: row.position,
    bgColor: row.bgColor ?? undefined,
    ...(row.healthCheckUrl ? { healthCheck: {
      url: row.healthCheckUrl,
      method: row.healthCheckMethod === "POST" ? "POST" as const : "GET" as const,
      intervalSeconds: row.healthCheckInterval,
    } } : {}),
  };
}

export function toAppRow(app: App): NewAppRow {
  if (app.icon.type === "icon") {
    return {
      id: app.id,
      name: app.name,
      iconType: "icon",
      iconUrl: null,
      iconName: app.icon.name,
      url: app.url,
      position: app.position,
      bgColor: app.bgColor ?? null,
      healthCheckUrl: app.healthCheck?.url ?? null,
      healthCheckMethod: app.healthCheck?.method ?? "GET",
      healthCheckInterval: app.healthCheck?.intervalSeconds ?? 60,
      createdAt: new Date(),
    };
  }

  return {
    id: app.id,
    name: app.name,
    iconType: app.icon.type,
    iconUrl: app.icon.url,
    iconName: null,
    url: app.url,
    position: app.position,
    bgColor: app.bgColor ?? null,
    healthCheckUrl: app.healthCheck?.url ?? null,
    healthCheckMethod: app.healthCheck?.method ?? "GET",
    healthCheckInterval: app.healthCheck?.intervalSeconds ?? 60,
    createdAt: new Date(),
  };
}