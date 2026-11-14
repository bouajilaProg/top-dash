import { describe, expect, it } from "vitest";
import { summarizeAvailability } from "./availability";

describe("availability summaries", () => {
  const now = 1700000000000;
  it("leaves unobserved time unknown and the percentage empty", () => {
    const result = summarizeAvailability([], 24, now);
    expect(result.percentage).toBeNull();
    expect(result.latest).toBeNull();
    expect(result.buckets).toHaveLength(60);
    expect(result.buckets.every((bucket) => bucket.unknown === 100)).toBe(true);
  });
  it("counts recorded checks without treating gaps as downtime", () => {
    const result = summarizeAvailability([
      { ok: true, status: 200, checkedAt: now - 1000 },
      { ok: false, status: 503, checkedAt: now - 500 },
      { ok: true, status: 204, checkedAt: now },
    ], 1, now);
    expect(result).toMatchObject({ total: 3, passed: 2, failed: 1 });
    expect(result.percentage).toBeCloseTo(200 / 3);
    expect(result.buckets.at(-1)).toMatchObject({ passed: 2, failed: 1, unknown: 0 });
    expect(result.buckets.filter((bucket) => bucket.unknown === 100)).toHaveLength(59);
    expect(result.latest).toEqual({ ok: true, status: 204, checkedAt: now });
  });
  it("includes boundaries and excludes old and future checks", () => {
    const result = summarizeAvailability([
      { ok: false, status: null, checkedAt: now - 3600001 },
      { ok: true, status: 200, checkedAt: now - 3600000 },
      { ok: false, status: 500, checkedAt: now },
      { ok: true, status: 200, checkedAt: now + 1 },
    ], 1, now);
    expect(result.total).toBe(2);
    expect(result.percentage).toBe(50);
    expect(result.buckets[0].healthy).toBe(100);
    expect(result.buckets.at(-1)?.unhealthy).toBe(100);
  });
  it.each([1, 24, 168] as const)("covers the selected %i-hour window", (hours) => {
    expect(summarizeAvailability([], hours, now)).toMatchObject({ from: now - hours * 3600000, to: now });
  });
});
