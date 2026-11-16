import type { HealthCheck, HealthResult } from "./health-check";
import { healthCheckSchema } from "./health-check";

// Share requests/results across tabs and drag remounts in this server process.
const checks = new Map<string, { result?: HealthResult; pending?: Promise<HealthResult> }>();

export async function checkAppHealth(id: string, config: HealthCheck): Promise<HealthResult> {
  const parsed = healthCheckSchema.safeParse(config);
  if (!parsed.success) return { ok: false, status: null, checkedAt: Date.now() };
  const key = JSON.stringify([id, parsed.data]);
  const entry = checks.get(key);
  if (entry?.pending) return entry.pending;
  if (entry?.result && Date.now() - entry.result.checkedAt < config.intervalSeconds * 1000) return entry.result;

  const current: { result?: HealthResult; pending?: Promise<HealthResult> } = {};
  if (checks.size >= 1000) checks.delete(checks.keys().next().value!);
  checks.set(key, current);
  current.pending = (async () => {
    let result: HealthResult;
    try {
      const response = await fetch(parsed.data.url, {
        method: parsed.data.method,
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(5000),
        // Send no dashboard cookies, auth headers, or request body.
      });
      result = { ok: response.ok, status: response.status, checkedAt: Date.now() };
      await response.body?.cancel().catch(() => {});
    } catch {
      result = { ok: false, status: null, checkedAt: Date.now() };
    }
    current.result = result;
    current.pending = undefined;
    return result;
  })();
  return current.pending;
}
