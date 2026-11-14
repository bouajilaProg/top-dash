"use client";

import { useState } from "react";
import { AvailabilityChartSkeleton } from "./AvailabilitySkeleton";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AvailabilityBucket, AvailabilityHistory } from "@/lib/availability";

function bucketTime(time: number) {
  return new Date(time).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function AvailabilityTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: AvailabilityBucket }[] }) {
  const bucket = payload?.[0]?.payload;
  if (!active || !bucket) return null;
  const total = bucket.passed + bucket.failed;
  return <div className="rounded-xl border border-neutral-200 bg-white p-3 text-xs text-neutral-800 shadow-lg">
    <p className="mb-1 font-medium">{bucketTime(bucket.time)}</p>
    {total ? <><p>{bucket.healthy.toFixed(1)}% successful checks</p><p>{bucket.passed} passed · {bucket.failed} failed</p></>
      : <p>No checks recorded</p>}
  </div>;
}

export default function AvailabilityChart({ history }: { history: AvailabilityHistory }) {
  const [ready, setReady] = useState(false);
  return (
    <div className="relative">
      {!ready && <div className="absolute inset-0"><AvailabilityChartSkeleton /></div>}
      <figure aria-hidden={!ready} className={ready ? "" : "invisible"} aria-label="Availability over time: green indicates successful checks, red failed checks, and gray no recorded checks.">
        <div className="h-56 min-w-0 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}
            onResize={(width, height) => { if (width > 0 && height > 0) setReady(true); }}>
            <BarChart data={history.buckets} margin={{ top: 12, right: 0, bottom: 8, left: -16 }} barCategoryGap="15%" accessibilityLayer>
              <CartesianGrid vertical={false} stroke="#e5e5e5" strokeDasharray="3 3" />
              <XAxis dataKey="time" tickFormatter={(value: number) => history.to - history.from > 86400000
                ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                : new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                minTickGap={50} tick={{ fontSize: 10, fill: "#737373" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(value: number) => `${value}%`}
                tick={{ fontSize: 10, fill: "#737373" }} axisLine={false} tickLine={false} />
              <Tooltip content={<AvailabilityTooltip />} cursor={{ fill: "#f5f5f5" }} />
              <Bar dataKey="healthy" name="Passed" stackId="availability" fill="#059669" isAnimationActive={false} />
              <Bar dataKey="unhealthy" name="Failed" stackId="availability" fill="#e11d48" isAnimationActive={false} />
              <Bar dataKey="unknown" name="No checks" stackId="availability" fill="#d4d4d4" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <figcaption className="mt-2 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-600" />Passed</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-rose-600" />Failed</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-neutral-300" />No checks</span>
        </figcaption>
      </figure>
    </div>
  );
}
