import { z } from "zod";

export const healthCheckSchema = z.object({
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

export type HealthCheck = z.infer<typeof healthCheckSchema>;
export type HealthStatus = "checking" | "healthy" | "unhealthy";
export interface HealthResult {
  ok: boolean;
  status: number | null;
  checkedAt: number;
}

export function healthCheckFromForm(form: FormData) {
  if (form.get("healthCheckEnabled") !== "true") return undefined;
  return {
    url: form.get("healthCheckUrl"),
    method: form.get("healthCheckMethod"),
    intervalSeconds: form.get("healthCheckInterval"),
  };
}
