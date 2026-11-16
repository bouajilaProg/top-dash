"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { TabGroup, TabList, Tab } from "@headlessui/react";
import type { App } from "@/static/MockData";
import type { AvailabilityHours } from "@/lib/availability";
import { availabilityOptions } from "@/lib/health-queries";
import AvailabilitySkeleton, { AvailabilityChartSkeleton } from "../AvailabilitySkeleton";
import ModalDialog from "./ModalDialog";

const AvailabilityChart = dynamic(() => import("../AvailabilityChart"), {
  ssr: false,
  loading: () => <AvailabilityChartSkeleton />,
});

const RANGES: { hours: AvailabilityHours; label: string }[] = [
  { hours: 1, label: "1 hour" },
  { hours: 24, label: "24 hours" },
  { hours: 168, label: "7 days" },
];

export default NiceModal.create(({ app }: { app: App }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  const [hours, setHours] = useState<AvailabilityHours>(24);
  const { data, isPending, isError, isFetching, refetch } = useQuery(availabilityOptions(app.id, hours));

  return (
    <ModalDialog
      title={`Availability — ${app.name}`}
      description="Recorded health check history and uptime."
      onClose={close}
      wide
    >
      <div className="space-y-5 overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-3">
          <TabGroup
            selectedIndex={RANGES.findIndex((r) => r.hours === hours)}
            onChange={(index) => setHours(RANGES[index].hours)}
          >
            <TabList className="flex rounded-lg bg-neutral-100 p-1" aria-label="Chart time range">
              {RANGES.map((range) => (
                <Tab
                  key={range.hours}
                  className="rounded-md px-3 py-1.5 text-xs font-medium text-neutral-500 outline-none transition-colors data-[selected]:bg-white data-[selected]:text-neutral-900 data-[selected]:shadow-sm data-[hover]:text-neutral-900 focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {range.label}
                </Tab>
              ))}
            </TabList>
          </TabGroup>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh history"
            title="Refresh history"
            className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "motion-safe:animate-spin" : ""}`} />
          </button>
        </div>
        {!app.healthCheck && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Health checks are off. Enable them in Edit App to collect new samples.
          </p>
        )}
        {isPending && <AvailabilitySkeleton />}
        {isError && (
          <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
            Could not load history. Use refresh to try again.
          </p>
        )}
        {data && (
          <div className="space-y-5" aria-busy={isFetching}>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="min-h-8 text-xs text-neutral-500">Successful checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">
                  {data.percentage === null ? "—" : `${data.percentage.toFixed(1)}%`}
                </p>
              </div>
              <div>
                <p className="min-h-8 text-xs text-neutral-500">Total checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{data.total}</p>
              </div>
              <div>
                <p className="min-h-8 text-xs text-neutral-500">Failed checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-rose-600">
                  {data.failed}
                </p>
              </div>
            </div>
            <AvailabilityChart history={data} />
            <p className="min-h-12 text-xs text-neutral-500">
              {data.latest ? (
                <>
                  Last check: {new Date(data.latest.checkedAt).toLocaleString()} ·{" "}
                  {data.latest.status === null ? "Network error or timeout" : `HTTP ${data.latest.status}`}
                </>
              ) : (
                "No checks recorded in this period yet. History starts with the next health check."
              )}
            </p>
          </div>
        )}
        <p className="border-t border-neutral-100 pt-4 text-xs leading-relaxed text-neutral-500">
          Based on recorded checks, not continuous uptime. Gray periods have no samples and are excluded from the percentage. Checks run while the dashboard is open. History is retained for 30 days.
        </p>
      </div>
    </ModalDialog>
  );
});
