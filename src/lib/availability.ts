import type { HealthResult } from "./health-check";

export const AVAILABILITY_RANGES = [1, 24, 168] as const;
export type AvailabilityHours = typeof AVAILABILITY_RANGES[number];
export const HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export interface AvailabilityBucket {
  time: number;
  passed: number;
  failed: number;
  healthy: number;
  unhealthy: number;
  unknown: number;
}
export interface AvailabilityHistory {
  from: number;
  to: number;
  total: number;
  passed: number;
  failed: number;
  percentage: number | null;
  hasHistory: boolean;
  latest: HealthResult | null;
  buckets: AvailabilityBucket[];
}

export function formatAvailability(percentage: number | null): string {
  if (percentage === null) return "–";
  if (percentage > 99.9 && percentage < 100) return ">99.9%";
  if (percentage > 0 && percentage < 0.1) return "<0.1%";
  return `${percentage.toFixed(1)}%`;
}

export function summarizeAvailability(samples: HealthResult[], hours: AvailabilityHours, now = Date.now()): AvailabilityHistory {
  const from = now - hours * 60 * 60 * 1000;
  const bucketCount = 60;
  const width = (now - from) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, index): AvailabilityBucket => ({
    time: from + index * width, passed: 0, failed: 0, healthy: 0, unhealthy: 0, unknown: 100,
  }));
  const observed = samples.filter((sample) => sample.checkedAt >= from && sample.checkedAt <= now);
  for (const sample of observed) {
    const index = Math.min(bucketCount - 1, Math.floor((sample.checkedAt - from) / width));
    if (sample.ok) buckets[index].passed++;
    else buckets[index].failed++;
  }
  for (const bucket of buckets) {
    const total = bucket.passed + bucket.failed;
    if (!total) continue;
    bucket.healthy = bucket.passed / total * 100;
    bucket.unhealthy = bucket.failed / total * 100;
    bucket.unknown = 0;
  }
  const passed = observed.filter((sample) => sample.ok).length;
  const latest = observed.reduce<HealthResult | null>((last, sample) => !last || sample.checkedAt > last.checkedAt ? sample : last, null);
  return { from, to: now, total: observed.length, passed, failed: observed.length - passed, hasHistory: observed.length > 0,
    percentage: observed.length ? passed / observed.length * 100 : null, latest, buckets };
}
