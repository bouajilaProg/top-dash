import { afterEach, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { appHealthOptions, availabilityOptions } from "./health-queries";

afterEach(() => vi.unstubAllGlobals());
it("caches health requests by app and config while retaining its interval", async () => {
  const client = new QueryClient();
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true, status: 200, checkedAt: 123 })));
  vi.stubGlobal("fetch", fetchMock);
  const config = { url: "https://example.com/health", method: "POST" as const, intervalSeconds: 30 };
  try {
    const options = appHealthOptions("app1", config);
    expect(options.refetchInterval).toBe(30000);
    expect(options.retry).toBe(false);
    expect((await client.fetchQuery(options)).ok).toBe(true);
    await client.fetchQuery(options);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/apps/app1/health", expect.objectContaining({ method: "POST" }));
    expect(appHealthOptions("app1", { ...config, url: "https://example.com/new" }).queryKey).not.toEqual(options.queryKey);
  } finally { client.clear(); }
});
it("treats health API failures as errors instead of successful checks", async () => {
  const client = new QueryClient();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
  try {
    await expect(client.fetchQuery(appHealthOptions("app1", { url: "https://example.com", method: "GET", intervalSeconds: 5 }))).rejects.toThrow("Health check unavailable");
  } finally { client.clear(); }
});
it("separates chart query ranges", () => {
  expect(availabilityOptions("app1", 1).queryKey).not.toEqual(availabilityOptions("app1", 24).queryKey);
});

it("gives different apps independent polling keys and intervals", () => {
  const first = appHealthOptions("first", { url: "https://example.com/health", method: "GET", intervalSeconds: 10 });
  const second = appHealthOptions("second", { url: "https://example.com/health", method: "POST", intervalSeconds: 90 });
  expect(first.queryKey).not.toEqual(second.queryKey);
  expect(first.refetchInterval).toBe(10000);
  expect(second.refetchInterval).toBe(90000);
});
