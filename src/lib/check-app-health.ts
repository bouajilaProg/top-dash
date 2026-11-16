import type { HealthCheck, HealthResult, EndpointHealthResult } from "./health-check";
import { healthCheckSchema } from "./health-check";

// Share requests/results across tabs and drag remounts in this server process.
const checks = new Map<string, { result?: HealthResult; pending?: Promise<HealthResult> }>();

async function probeEndpoint(check: HealthCheck): Promise<EndpointHealthResult> {
  const parsed = healthCheckSchema.safeParse(check);
  if (!parsed.success) return { name: check.name, url: check.url, ok: false, status: null };
  try {
    const response = await fetch(parsed.data.url, {
      method: parsed.data.method,
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
      // Send no dashboard cookies, auth headers, or request body.
    });
    const ok = response.ok;
    const status = response.status;
    await response.body?.cancel().catch(() => {});
    return { name: check.name, url: parsed.data.url, ok, status };
  } catch {
    return { name: check.name, url: check.url, ok: false, status: null };
  }
}

export async function checkAppHealth(id: string, config: HealthCheck | HealthCheck[]): Promise<HealthResult> {
  const configs = Array.isArray(config) ? config : [config];
  if (configs.length === 0) return { ok: false, status: null, checkedAt: Date.now() };

  const parsedConfigs = configs.map((c) => healthCheckSchema.safeParse(c));
  if (parsedConfigs.some((p) => !p.success)) {
    return { ok: false, status: null, checkedAt: Date.now() };
  }

  const key = JSON.stringify([id, configs]);
  const entry = checks.get(key);
  const minInterval = Math.min(...configs.map((c) => c.intervalSeconds || 60));
  if (entry?.pending) return entry.pending;
  if (entry?.result && Date.now() - entry.result.checkedAt < minInterval * 1000) return entry.result;

  const current: { result?: HealthResult; pending?: Promise<HealthResult> } = {};
  if (checks.size >= 1000) checks.delete(checks.keys().next().value!);
  checks.set(key, current);

  current.pending = (async () => {
    let result: HealthResult;
    try {
      const endpoints = await Promise.all(configs.map(probeEndpoint));
      const allOk = endpoints.every((e) => e.ok);
      const firstFailing = endpoints.find((e) => !e.ok);
      const overallStatus = allOk
        ? (endpoints[0]?.status ?? 200)
        : (firstFailing?.status ?? null);

      result = {
        ok: allOk,
        status: overallStatus,
        checkedAt: Date.now(),
        endpoints,
      };
    } catch {
      result = { ok: false, status: null, checkedAt: Date.now() };
    }
    current.result = result;
    current.pending = undefined;
    return result;
  })();

  return current.pending;
}
