"use client";

import { useId } from "react";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";

export default function AppHealthSettings({ value, onChange, appUrl }: {
  value: HealthCheck | undefined; onChange: (value: HealthCheck | undefined) => void; appUrl: string;
}) {
  const id = useId();
  const validation = value ? healthCheckSchema.safeParse(value) : null;
  return (
    <section className="space-y-3 border-t border-neutral-200 pt-4" aria-labelledby={`${id}-heading`}>
      <label className="flex items-center justify-between text-sm font-medium text-neutral-700">
        <span id={`${id}-heading`}>Health check</span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="text-xs text-neutral-500">{value ? "On" : "Off"}</span>
          <input type="checkbox" role="switch" aria-label="Health check for this app" aria-checked={!!value}
            className="toggle toggle-sm toggle-primary border-neutral-400 bg-neutral-200 text-neutral-500 checked:border-primary checked:bg-primary/10 checked:text-primary" checked={!!value}
            onChange={(event) => onChange(event.target.checked ? {
              url: /^https?:\/\//i.test(appUrl) ? appUrl : `https://${appUrl}`, method: "GET", intervalSeconds: 60,
            } : undefined)} />
        </span>
      </label>
      {value && <>
        <label htmlFor={`${id}-url`} className="block text-xs font-medium text-neutral-700">Check URL</label>
        <input id={`${id}-url`} type="url" value={value.url} placeholder="https://app.example.com/health"
          onChange={(event) => onChange({ ...value, url: event.target.value })}
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900" />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-neutral-700">Method
            <select value={value.method} onChange={(event) => onChange({ ...value, method: event.target.value as HealthCheck["method"] })}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900">
              <option value="GET">GET</option><option value="POST">POST</option>
            </select>
          </label>
          <label className="text-xs font-medium text-neutral-700">Interval (seconds)
            <input type="number" min={5} max={86400} step={1} value={value.intervalSeconds || ""}
              onChange={(event) => onChange({ ...value, intervalSeconds: Number(event.target.value) })}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900" />
          </label>
        </div>
        {validation && !validation.success && <p role="alert" className="text-xs text-red-600">{validation.error.errors[0]?.message}</p>}
        <p className="text-xs text-neutral-500">Checks run while the dashboard is open. Redirects are followed. A 2xx response enables launch. Failed checks gray out the app; it stays movable and editable. POST sends an empty body.</p>
      </>}
    </section>
  );
}
