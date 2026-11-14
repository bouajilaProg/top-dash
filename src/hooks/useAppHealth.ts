"use client";

import { useEffect, useState } from "react";
import type { App } from "@/static/MockData";
import type { HealthCheck, HealthStatus } from "@/lib/health-check";

export function useAppHealth(apps: App[]): Record<string, HealthStatus> {
  const [results, setResults] = useState<Record<string, { config: string; status: HealthStatus }>>({});
  // Reordering or editing appearance doesn't restart checks; health config edits do.
  const configKey = JSON.stringify(apps.filter((app) => app.healthCheck)
    .map((app) => ({ id: app.id, config: app.healthCheck! })).sort((a, b) => a.id.localeCompare(b.id)));

  useEffect(() => {
    const configs: { id: string; config: HealthCheck }[] = JSON.parse(configKey);
    let active = true;
    const controller = new AbortController();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    for (const { id, config } of configs) {
      async function poll() {
        let status: HealthStatus = "unhealthy";
        try {
          const response = await fetch(`/api/apps/${encodeURIComponent(id)}/health`, {
            method: "POST", cache: "no-store", signal: controller.signal,
          });
          if (response.ok) {
            const result = await response.json();
            if (result.ok === true) status = "healthy";
          }
        } catch {
          // A failed request also disables launch until the next successful check.
        }
        if (!active) return;
        setResults((previous) => ({ ...previous, [id]: { config: JSON.stringify(config), status } }));
        const timer = setTimeout(() => {
          timers.delete(timer);
          void poll();
        }, config.intervalSeconds * 1000);
        timers.add(timer);
      }
      void poll();
    }
    return () => {
      active = false;
      controller.abort();
      timers.forEach(clearTimeout);
    };
  }, [configKey]);

  return Object.fromEntries(apps.filter((app) => app.healthCheck).map((app) => [app.id,
    results[app.id]?.config === JSON.stringify(app.healthCheck) ? results[app.id].status : "checking",
  ]));
}
