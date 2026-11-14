const pulse = "rounded bg-neutral-200 motion-safe:animate-pulse";

export function AvailabilityChartSkeleton() {
  return (
    <div role="status" aria-label="Loading availability chart">
      <div aria-hidden="true" className="flex h-56 items-end gap-1.5 border-b border-neutral-200 px-6 pb-8 pt-3">
        {Array.from({ length: 30 }, (_, index) => (
          <div key={index} className={`h-full min-w-0 flex-1 ${pulse}`} />
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex h-4 items-center gap-4">
        <div className={`h-3 w-14 ${pulse}`} />
        <div className={`h-3 w-14 ${pulse}`} />
        <div className={`h-3 w-20 ${pulse}`} />
      </div>
      <span className="sr-only">Loading availability chart…</span>
    </div>
  );
}

export default function AvailabilitySkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div aria-hidden="true" className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index}>
            <div className="h-8"><div className={`h-4 w-20 max-w-full ${pulse}`} /></div>
            <div className={`mt-1 h-8 w-16 ${pulse}`} />
          </div>
        ))}
      </div>
      <AvailabilityChartSkeleton />
      <div aria-hidden="true" className="min-h-12"><div className={`h-4 w-56 max-w-full ${pulse}`} /></div>
    </div>
  );
}
