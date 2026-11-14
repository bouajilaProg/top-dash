"use client";

import { useEffect } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { App } from "@/static/MockData";
import type { HealthStatus } from "@/lib/health-check";
import { appHealthOptions } from "@/lib/health-queries";

export function useAppHealth(apps: App[]): Record<string, HealthStatus> {
  const queryClient = useQueryClient();
  const monitored = apps.filter((app) => app.healthCheck);
  const results = useQueries({ queries: monitored.map((app) => appHealthOptions(app.id, app.healthCheck!)) });
  // Refresh open charts after a check has been recorded, without adding another probe.
  const updates = JSON.stringify(results.map((result, index) => [monitored[index].id, result.dataUpdatedAt]));
  useEffect(() => {
    const entries: [string, number][] = JSON.parse(updates);
    for (const [id, updatedAt] of entries) {
      if (updatedAt) void queryClient.invalidateQueries({ queryKey: ["availability", id] });
    }
  }, [queryClient, updates]);

  return Object.fromEntries(monitored.map((app, index) => {
    const result = results[index];
    const status: HealthStatus = result.isError ? "unhealthy" : !result.data ? "checking" : result.data.ok ? "healthy" : "unhealthy";
    return [app.id, status];
  }));
}
