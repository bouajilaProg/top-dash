"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { useQuery } from "@tanstack/react-query";
import { Activity, RefreshCw, X } from "lucide-react";
import type { App } from "@/static/MockData";
import type { AvailabilityHours } from "@/lib/availability";
import { availabilityOptions } from "@/lib/health-queries";
import AvailabilitySkeleton, { AvailabilityChartSkeleton } from "../AvailabilitySkeleton";

const AvailabilityChart = dynamic(() => import("../AvailabilityChart"), {
  ssr: false,
  loading: () => <AvailabilityChartSkeleton />,
});

export default NiceModal.create(({ app }: { app: App }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  const [hours, setHours] = useState<AvailabilityHours>(24);
  const { data, isPending, isError, isFetching, refetch } = useQuery(availabilityOptions(app.id, hours));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={close}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div role="dialog" aria-modal="true" aria-labelledby="availability-title"
        className="relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 bg-white text-neutral-900 shadow-2xl"
        onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-neutral-100 px-6 py-5">
          <div className="min-w-0"><h2 id="availability-title" className="flex items-center gap-2 text-lg font-semibold"><Activity className="h-5 w-5 text-emerald-600" />Availability</h2>
            <p className="mt-1 truncate text-sm text-neutral-500">{app.name}</p></div>
          <button type="button" onClick={close} aria-label="Close availability" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex rounded-lg bg-neutral-100 p-1" aria-label="Chart time range">
              {([{ hours: 1, label: "1 hour" }, { hours: 24, label: "24 hours" }, { hours: 168, label: "7 days" }] as const).map((range) => (
                <button key={range.hours} type="button" aria-pressed={hours === range.hours} onClick={() => setHours(range.hours)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${hours === range.hours ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"}`}>{range.label}</button>
              ))}
            </div>
            <button type="button" onClick={() => void refetch()} disabled={isFetching} aria-label="Refresh history" title="Refresh history" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 disabled:opacity-40"><RefreshCw className={`h-4 w-4 ${isFetching ? "motion-safe:animate-spin" : ""}`} /></button>
          </div>
          {!app.healthCheck && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Health checks are off. Enable them in Edit App to collect new samples.</p>}
          {isPending && <AvailabilitySkeleton />}
          {isError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">Could not load history. Use refresh to try again.</p>}
          {data && <div className="space-y-5" aria-busy={isFetching}>
            <div className="grid grid-cols-3 gap-3">
              <div><p className="min-h-8 text-xs text-neutral-500">Successful checks</p><p className="mt-1 text-2xl font-semibold tracking-tight">{data.percentage === null ? "—" : `${data.percentage.toFixed(1)}%`}</p></div>
              <div><p className="min-h-8 text-xs text-neutral-500">Total checks</p><p className="mt-1 text-2xl font-semibold tracking-tight">{data.total}</p></div>
              <div><p className="min-h-8 text-xs text-neutral-500">Failed checks</p><p className="mt-1 text-2xl font-semibold tracking-tight text-rose-600">{data.failed}</p></div>
            </div>
            <AvailabilityChart history={data} />
            <p className="min-h-12 text-xs text-neutral-500">
              {data.latest ? <>Last check: {new Date(data.latest.checkedAt).toLocaleString()} · {data.latest.status === null ? "Network error or timeout" : `HTTP ${data.latest.status}`}</>
                : "No checks recorded in this period yet. History starts with the next health check."}
            </p>
          </div>}
          <p className="border-t border-neutral-100 pt-4 text-xs leading-relaxed text-neutral-500">Based on recorded checks, not continuous uptime. Gray periods have no samples and are excluded from the percentage. Checks run while the dashboard is open. History is retained for 30 days.</p>
        </div>
      </div>
    </div>
  );
});
