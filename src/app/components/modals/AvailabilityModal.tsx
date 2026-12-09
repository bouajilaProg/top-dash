"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { useQuery } from "@tanstack/react-query";
import Button from "@cloudscape-design/components/button";
import SegmentedControl from "@cloudscape-design/components/segmented-control";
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
          <SegmentedControl
            label="Chart time range"
            selectedId={String(hours)}
            options={RANGES.map(({ hours, label }) => ({ id: String(hours), text: label }))}
            onChange={({ detail }) => {
              const range = RANGES.find(({ hours }) => String(hours) === detail.selectedId);
              if (range) setHours(range.hours);
            }}
          />
          <Button
            iconName="refresh"
            variant="icon"
            onClick={() => void refetch()}
            disabled={isFetching}
            ariaLabel="Refresh history"
          />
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
                <p className="min-h-8 text-xs text-base-content/70">Successful checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">
                  {data.percentage === null ? "—" : `${data.percentage.toFixed(1)}%`}
                </p>
              </div>
              <div>
                <p className="min-h-8 text-xs text-base-content/70">Total checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{data.total}</p>
              </div>
              <div>
                <p className="min-h-8 text-xs text-base-content/70">Failed checks</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-rose-600">
                  {data.failed}
                </p>
              </div>
            </div>
            <AvailabilityChart history={data} />
            <p className="min-h-12 text-xs text-base-content/70">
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
        <p className="border-t border-base-content/15 pt-4 text-xs leading-relaxed text-base-content/70">
          Based on recorded checks, not continuous uptime. Gray periods have no samples and are excluded from the percentage. Checks run while the dashboard is open. History is retained for 30 days.
        </p>
      </div>
    </ModalDialog>
  );
});
