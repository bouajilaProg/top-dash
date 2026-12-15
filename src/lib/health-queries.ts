import { queryOptions } from "@tanstack/react-query";
import type { HealthCheck, HealthResult } from "./health-check";
import { healthCheckIntervalMs } from "./health-check";
import type { AvailabilityHistory, AvailabilityHours } from "./availability";

export function appHealthOptions(id: string, config: HealthCheck | HealthCheck[]) {
  const configs = Array.isArray(config) ? config : [config];
  const interval = healthCheckIntervalMs(configs);
  return queryOptions({
    queryKey: ["app-health", id, config] as const,
    queryFn: async ({ signal }): Promise<HealthResult | null> => {
      const response = await fetch(`/api/apps/${encodeURIComponent(id)}/health`, { method: "GET", cache: "no-store", signal });
      if (!response.ok) throw new Error("Health check unavailable");
      return response.json();
    },
    staleTime: interval,
    refetchInterval: (query) => query.state.data === null ? 1000 : interval,
    networkMode: "always",
    retry: false,
  });
}

export function availabilityOptions(id: string, hours: AvailabilityHours) {
  return queryOptions({
    queryKey: ["availability", id, hours] as const,
    queryFn: async ({ signal }): Promise<AvailabilityHistory> => {
      const response = await fetch(`/api/apps/${encodeURIComponent(id)}/health/history?hours=${hours}`, { cache: "no-store", signal });
      if (!response.ok) throw new Error("Could not load availability history");
      return response.json();
    },
    staleTime: 0,
    retry: false,
  });
}
