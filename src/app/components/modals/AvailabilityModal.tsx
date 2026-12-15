"use client";

import { useCallback, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { useQuery } from "@tanstack/react-query";
import Button from "@cloudscape-design/components/button";
import Icon from "@cloudscape-design/components/icon";
import SegmentedControl from "@cloudscape-design/components/segmented-control";
import { Activity } from "lucide-react";
import type { App } from "@/static/MockData";
import { formatAvailability, type AvailabilityHours } from "@/lib/availability";
import { availabilityOptions } from "@/lib/health-queries";
import AvailabilitySkeleton from "../AvailabilitySkeleton";
import AvailabilityTimeline from "../AvailabilityTimeline";
import ModalDialog from "./ModalDialog";

const RANGES: { hours: AvailabilityHours; label: string }[] = [
  { hours: 1, label: "1 hour" },
  { hours: 24, label: "24 hours" },
  { hours: 168, label: "7 days" },
];
const RANGE_OPTIONS = RANGES.map(({ hours, label }) => ({ id: String(hours), text: label }));

export default NiceModal.create(({ app }: { app: App }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  const [hours, setHours] = useState<AvailabilityHours>(24);
  const { data, isPending, isError, isFetching, refetch } = useQuery(availabilityOptions(app.id, hours));
  const monitoring = Boolean(app.healthCheck || app.healthChecks?.length);

  return (
    <ModalDialog title={`Availability · ${app.name}`} onClose={close}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            label="Availability time range"
            selectedId={String(hours)}
            options={RANGE_OPTIONS}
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
        {!monitoring && data?.hasHistory !== false && (
          <p className="flex items-center gap-2 rounded-md bg-warning/8 px-2.5 py-2 text-xs font-medium text-warning">
            <Icon name="status-warning" />
            Monitoring is off. Enable health checks in Edit App to resume.
          </p>
        )}
        {isPending && <AvailabilitySkeleton />}
        {isError && (
          <p role="alert" className="rounded-md bg-error/8 px-2.5 py-2 text-sm text-error">
            Could not load history. Use refresh to try again.
          </p>
        )}
        {data && (
          <div className="space-y-3.5 text-base-content" aria-busy={isFetching}>
            <dl className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="min-w-0">
                <dt className="text-xs text-base-content/70">Availability</dt>
                <dd className="mt-0.5 text-xl leading-tight font-semibold sm:text-2xl">{formatAvailability(data.percentage)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-base-content/70">Total checks</dt>
                <dd className="mt-0.5 text-xl leading-tight font-semibold sm:text-2xl">{data.total.toLocaleString()}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-base-content/70">Failed checks</dt>
                <dd className={`mt-0.5 text-xl leading-tight font-semibold sm:text-2xl ${data.failed > 0 ? "text-error" : ""}`}>
                  {data.failed.toLocaleString()}
                </dd>
              </div>
            </dl>
            {data.total > 0 ? (
              <AvailabilityTimeline history={data} />
            ) : (
              <div className="flex items-start gap-3 rounded-md border border-base-content/15 px-3 py-3">
                <Activity aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-base-content/70" />
                <div className="space-y-0.5">
                  <h2 className="text-sm font-medium">{data.hasHistory ? "No checks in this time range" : "No health check history"}</h2>
                  <p className="text-xs leading-relaxed text-base-content/70">
                    {data.hasHistory ? (hours === 168 ? "The last recorded check is older than 7 days." : "Choose a longer time range to see older checks.")
                      : monitoring ? "Data will appear after the server records the first check."
                      : "Monitoring is off. Enable health checks in Edit App to start collecting data."}
                  </p>
                </div>
              </div>
            )}
            {data.latest && (
              <p className="text-xs text-base-content/70">
                Last check <time dateTime={new Date(data.latest.checkedAt).toISOString()}>{new Date(data.latest.checkedAt).toLocaleString()}</time>
                {" · "}{data.latest.status === null ? "Network error or timeout" : `HTTP ${data.latest.status}`}
              </p>
            )}
          </div>
        )}
        <footer className="border-t border-base-content/15 pt-2.5 text-xs leading-relaxed text-base-content/70">
          Availability uses recorded checks. Checks run while the server is online. History is kept for 30 days.
        </footer>
      </div>
    </ModalDialog>
  );
});
