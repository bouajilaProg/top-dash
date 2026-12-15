"use client";

import { useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { formatAvailability, type AvailabilityHistory } from "@/lib/availability";

const legend = [
  { label: "Successful", color: "bg-success/55" },
  { label: "Failed", color: "bg-error/55" },
  { label: "No data", color: "bg-base-content/15" },
];

const intervalFormat = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const compactQuery = "(max-width: 639px), (pointer: coarse)";
const isCompact = () => window.matchMedia(compactQuery).matches;
const serverIsCompact = () => true;

function subscribeToCompact(listener: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getSegments(history: AvailabilityHistory, groupSize: number) {
  const segments = [];
  const { buckets, to } = history;
  for (let start = 0; start < buckets.length; start += groupSize) {
    const group = buckets.slice(start, start + groupSize);
    let passed = 0;
    let failed = 0;
    let gaps = 0;
    for (const bucket of group) {
      passed += bucket.passed;
      failed += bucket.failed;
      if (bucket.passed + bucket.failed === 0) gaps++;
    }
    const total = passed + failed;
    const interval = intervalFormat.formatRange(group[0].time, buckets[start + groupSize]?.time ?? to);
    const percentage = total ? passed / total * 100 : null;
    const gapShare = gaps / group.length;
    segments.push({
      passed, failed, interval, percentage,
      gapShare,
      successShare: total ? passed / total * (1 - gapShare) : 0,
      failureShare: total ? failed / total * (1 - gapShare) : 0,
    });
  }
  return segments;
}

function TimelineSegments({ segments }: { segments: ReturnType<typeof getSegments> }) {
  const [tabStop, setTabStop] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const activeIndex = hovered ?? focused;
  const active = activeIndex === null ? undefined : segments[activeIndex];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = Math.max(0, tabStop - 1); break;
      case "ArrowRight": next = Math.min(segments.length - 1, tabStop + 1); break;
      case "Home": next = 0; break;
      case "End": next = segments.length - 1; break;
      case "Escape":
        if (activeIndex === null) return;
        event.stopPropagation();
        setHovered(null);
        setFocused(null);
        return;
      default: return;
    }
    event.preventDefault();
    setHovered(null);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <div
      role="group"
      aria-label="Time intervals. Use Left and Right arrow keys to move between intervals."
      className="relative"
      onKeyDown={handleKeyDown}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(null);
      }}
    >
      <div className="flex gap-0.5 sm:gap-[3px]">
        {segments.map((segment, index) => {
          const { interval, percentage, passed, failed, successShare, failureShare, gapShare } = segment;
          const summary = percentage === null ? "No data" : `${formatAvailability(percentage)} availability`;
          const hasGaps = gapShare > 0 && percentage !== null;
          return (
            <button
              key={index}
              type="button"
              tabIndex={index === tabStop ? 0 : -1}
              aria-label={`${interval}. ${summary}. ${passed} successful checks, ${failed} failed checks.${hasGaps ? " Includes periods with no data." : ""}`}
              className="relative flex h-8 min-w-0 flex-1 cursor-pointer flex-col overflow-hidden rounded-sm hover:ring-1 hover:ring-base-content/50 active:ring-2 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHovered(index);
              }}
              onFocus={() => {
                setTabStop(index);
                setFocused(index);
              }}
              onBlur={() => setFocused(null)}
              onClick={(event) => {
                event.currentTarget.focus();
                setFocused(index);
              }}
            >
              <span aria-hidden="true" className={legend[0].color} style={{ height: `${successShare * 100}%` }} />
              <span aria-hidden="true" className={legend[1].color} style={{ height: `${failureShare * 100}%` }} />
              <span aria-hidden="true" className={legend[2].color} style={{ height: `${gapShare * 100}%` }} />
            </button>
          );
        })}
      </div>
      {active && activeIndex !== null && (
        <div
          aria-hidden="true"
          className="absolute bottom-full z-20 w-full max-w-64 pb-2"
          style={{ left: `clamp(0px, calc(${(activeIndex + 0.5) / segments.length * 100}% - 8rem), calc(100% - min(100%, 16rem)))` }}
        >
          <div className="space-y-1 rounded-md border border-base-content/20 bg-base-100 px-3 py-2 text-xs leading-relaxed text-base-content">
            <p className="font-medium">{active.interval}</p>
            <p className="text-base-content/70">
              Availability {formatAvailability(active.percentage)}
            </p>
            <p className="tabular-nums text-base-content/70">{active.passed} successful · {active.failed} failed</p>
            {active.gapShare > 0 && active.percentage !== null && (
              <p className="text-base-content/70">Includes periods with no data</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AvailabilityTimeline({ history }: { history: AvailabilityHistory }) {
  const compact = useSyncExternalStore(subscribeToCompact, isCompact, serverIsCompact);
  const segments = getSegments(history, compact ? 5 : 1);
  const duration = history.to - history.from;
  const labels = duration > 86400000 ? dateFormat : duration === 86400000 ? intervalFormat : timeFormat;

  return (
    <figure aria-label="Availability timeline">
      <TimelineSegments key={segments.length} segments={segments} />
      <div className="mt-1.5 flex justify-between gap-2 text-xs tabular-nums text-base-content/70">
        <time dateTime={new Date(history.from).toISOString()}>{labels.format(history.from)}</time>
        {duration !== 86400000 && (
          <time dateTime={new Date((history.from + history.to) / 2).toISOString()}>
            {labels.format((history.from + history.to) / 2)}
          </time>
        )}
        <time dateTime={new Date(history.to).toISOString()}>{labels.format(history.to)}</time>
      </div>
      <figcaption className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/70">
        {legend.map(({ label, color }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2 rounded-sm ${color}`} />{label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
