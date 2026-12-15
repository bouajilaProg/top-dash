export default function AvailabilitySkeleton() {
  return (
    <div role="status" aria-label="Loading availability history" className="space-y-3">
      <div aria-hidden="true" className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className="h-3 w-20 max-w-full rounded bg-base-content/10" />
            <div className="h-6 w-12 max-w-full rounded bg-base-content/10" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="h-8 rounded bg-base-content/10" />
    </div>
  );
}
