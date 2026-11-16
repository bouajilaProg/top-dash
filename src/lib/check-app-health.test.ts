import { afterEach, describe, expect, it, vi } from "vitest";
import { checkAppHealth } from "./check-app-health";
import type { HealthCheck } from "./health-check";

const config: HealthCheck = { url: "http://192.168.1.20:8080/health", method: "GET", intervalSeconds: 10 };
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("health requests", () => {
  it.each([200, 204, 401, 500])("treats HTTP %i according to response.ok", async (status) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await checkAppHealth(`status-${status}`, config);
    expect(result).toMatchObject({ ok: status >= 200 && status < 300, status });
    expect(fetchMock).toHaveBeenCalledWith(config.url, expect.objectContaining({ method: "GET", cache: "no-store", redirect: "follow" }));
    expect(fetchMock.mock.calls[0][1].headers).toBeUndefined();
  });

  it("sends POST with an empty body and a five-second timeout", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await checkAppHealth("post", { ...config, method: "POST" });
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it("marks network errors and timeouts unhealthy", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Timed out", "TimeoutError")));
    expect(await checkAppHealth("timeout", config)).toMatchObject({ ok: false, status: null });
  });

  it("deduplicates concurrent checks and recovers at the configured interval", async () => {
    let now = 100000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const [first, concurrent] = await Promise.all([checkAppHealth("retry", config), checkAppHealth("retry", config)]);
    expect(first.ok).toBe(false);
    expect(concurrent).toEqual(first);
    now += 9000;
    expect(await checkAppHealth("retry", config)).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    now += 1000;
    expect((await checkAppHealth("retry", config)).ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rechecks immediately after a config change", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await checkAppHealth("edited", config);
    await checkAppHealth("edited", { ...config, method: "POST" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid saved configuration without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await checkAppHealth("invalid", { ...config, url: "file:///etc/passwd" })).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("checks composed apps with multiple endpoints and reports healthy only when all pass", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const composedConfig: HealthCheck[] = [
      { name: "Frontend", url: "https://example.com", method: "GET", intervalSeconds: 30 },
      { name: "API", url: "https://api.example.com/health", method: "GET", intervalSeconds: 30 },
    ];

    const result = await checkAppHealth("composed-app", composedConfig);
    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.endpoints).toHaveLength(2);
    expect(result.endpoints?.[0]).toMatchObject({ name: "Frontend", ok: true, status: 200 });
    expect(result.endpoints?.[1]).toMatchObject({ name: "API", ok: true, status: 200 });
  });

  it("marks composed app unhealthy if any endpoint fails", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    const composedConfig: HealthCheck[] = [
      { name: "Frontend", url: "https://example.com", method: "GET", intervalSeconds: 30 },
      { name: "API", url: "https://api.example.com/health", method: "GET", intervalSeconds: 30 },
    ];

    const result = await checkAppHealth("composed-failing", composedConfig);
    expect(result.ok).toBe(false);
    expect(result.status).toBe(503);
    expect(result.endpoints).toHaveLength(2);
    expect(result.endpoints?.[0]?.ok).toBe(true);
    expect(result.endpoints?.[1]?.ok).toBe(false);
  });
});
