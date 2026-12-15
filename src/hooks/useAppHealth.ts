"use client";

import { useEffect } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { App } from "@/static/MockData";
import type { HealthStatus } from "@/lib/health-check";
import { appHealthOptions } from "@/lib/health-queries";

export function useAppHealth(apps: App[]): Record<string, HealthStatus> {
  const queryClient = useQueryClient();
  const monitored = apps.filter((app) => app.healthCheck || (app.healthChecks && app.healthChecks.length > 0));
  const results = useQueries({
    queries: monitored.map((app) => {
      const config = app.healthChecks && app.healthChecks.length > 0 ? app.healthChecks : app.healthCheck!;
      return appHealthOptions(app.id, config);
    }),
  });
  // Refresh an open chart when the server reports a new sample.
  const updates = JSON.stringify(results.map((result, index) => [monitored[index].id, result.data?.checkedAt ?? null]));
  useEffect(() => {
    const entries: [string, number | null][] = JSON.parse(updates);
    for (const [id, updatedAt] of entries) {
      if (updatedAt !== null) void queryClient.invalidateQueries({ queryKey: ["availability", id] });
    }
  }, [queryClient, updates]);

  return Object.fromEntries(monitored.map((app, index) => {
    const result = results[index];
    const status: HealthStatus = result.isError ? "unhealthy" : !result.data ? "checking" : result.data.ok ? "healthy" : "unhealthy";
    return [app.id, status];
  }));
}
