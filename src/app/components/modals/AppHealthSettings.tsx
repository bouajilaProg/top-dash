"use client";

import { useId, useState } from "react";
import { Switch, Field, Label } from "@headlessui/react";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";

const inputClass = "w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400";

export default function AppHealthSettings({ value, onChange, appUrl }: {
  value: HealthCheck | undefined; onChange: (value: HealthCheck | undefined) => void; appUrl: string;
}) {
  const id = useId();
  // Remember unsaved fields when toggling this app off and back on in the editor.
  const [draft, setDraft] = useState<HealthCheck | undefined>(value);
  const config = value ?? draft ?? {
    url: appUrl.trim() ? (/^https?:\/\//i.test(appUrl) ? appUrl : `https://${appUrl}`) : "",
    method: "GET", intervalSeconds: 60,
  };
  const validation = value ? healthCheckSchema.safeParse(value) : null;
  function update(next: HealthCheck) { setDraft(next); onChange(next); }

  return (
    <section className="space-y-4 border-t border-neutral-100 pt-6" aria-labelledby={`${id}-heading`}>
      <div className="flex items-center justify-between gap-3">
        <span id={`${id}-heading`} className="text-sm font-semibold text-neutral-900">Health check</span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="text-xs font-normal text-neutral-500">{value ? "On" : "Off"}</span>
          <Switch
            as="input"
            type="checkbox"
            aria-label="Health check for this app"
            checked={!!value}
            onChange={(checked: boolean) => {
              if (checked) onChange(config);
              else { setDraft(value); onChange(undefined); }
            }}
            className="toggle toggle-sm toggle-primary border-neutral-400 bg-neutral-200 text-neutral-500 checked:border-primary checked:bg-primary/10 checked:text-primary cursor-pointer"
          />
        </span>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500">Check this app’s availability on its own schedule.</p>
      <fieldset disabled={!value} className="space-y-3">
        <Field>
          <Label htmlFor={`${id}-url`} className="mb-1.5 block text-xs font-medium text-neutral-600">Check URL</Label>
          <input id={`${id}-url`} type="url" disabled={!value} value={config.url} placeholder="https://app.example.com/health"
            onChange={(event) => update({ ...config, url: event.target.value })} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-neutral-600">Method
            <select disabled={!value} value={config.method} onChange={(event) => update({ ...config, method: event.target.value as HealthCheck["method"] })}
              className={`mt-1.5 ${inputClass}`}><option value="GET">GET</option><option value="POST">POST</option></select>
          </label>
          <label className="text-xs font-medium text-neutral-600">Interval (seconds)
            <input disabled={!value} type="number" min={5} max={86400} step={1} value={config.intervalSeconds || ""}
              onChange={(event) => update({ ...config, intervalSeconds: event.target.valueAsNumber || 0 })}
              className={`mt-1.5 ${inputClass}`} />
          </label>
        </div>
      </fieldset>
      {validation && !validation.success && <p role="alert" className="text-xs text-rose-600">{validation.error.errors[0]?.message}</p>}
      <p className="text-[11px] leading-relaxed text-neutral-400">A successful response enables launch. Failed checks gray out the app. POST sends an empty body.</p>
    </section>
  );
}
