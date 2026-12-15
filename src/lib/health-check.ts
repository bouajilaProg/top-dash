import { z } from "zod";

export const healthCheckSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().max(100).optional(),
  url: z.string().trim().max(2048).refine((value) => {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Health check URL must be an HTTP or HTTPS URL without credentials"),
  method: z.enum(["GET", "POST"], { message: "Health check method must be GET or POST" }),
  intervalSeconds: z.coerce.number().int().min(5, "Check interval must be at least 5 seconds").max(86400, "Check interval must be at most 86400 seconds"),
});

export const healthChecksSchema = z.array(healthCheckSchema).min(1, "At least one health check is required");

export type HealthCheck = z.infer<typeof healthCheckSchema>;
export type HealthStatus = "checking" | "healthy" | "unhealthy";

export function healthCheckIntervalMs(checks: HealthCheck[]): number {
  return Math.min(...checks.map((check) => check.intervalSeconds || 60)) * 1000;
}

export interface EndpointHealthResult {
  id?: string;
  name?: string;
  url: string;
  ok: boolean;
  status: number | null;
}

export interface HealthResult {
  ok: boolean;
  status: number | null;
  checkedAt: number;
  endpoints?: EndpointHealthResult[];
}

export function healthCheckFromForm(form: FormData): Record<string, unknown> | undefined {
  if (form.get("healthCheckEnabled") !== "true") return undefined;
  const raw = form.get("healthChecks")?.toString();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed[0];
      }
    } catch {
      /* ignore */
    }
  }
  const url = form.get("healthCheckUrl");
  if (!url) return undefined;
  return {
    url,
    method: form.get("healthCheckMethod"),
    intervalSeconds: form.get("healthCheckInterval"),
  };
}


export function healthChecksFromForm(form: FormData): unknown[] | undefined {
  if (form.get("healthCheckEnabled") !== "true") return undefined;
  const raw = form.get("healthChecks")?.toString();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      /* ignore */
    }
  }
  const single = healthCheckFromForm(form);
  return single ? [single] : undefined;
}
