"use client";

import { useId, useState } from "react";
import { Switch, Field, Label, Button } from "@headlessui/react";
import { Plus, Trash2 } from "lucide-react";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";

const inputClass = "w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400";

export default function AppHealthSettings({ value, onChange, appUrl }: {
  value: HealthCheck | HealthCheck[] | undefined;
  onChange: (value: HealthCheck | HealthCheck[] | undefined) => void;
  appUrl: string;
}) {
  const id = useId();
  const initialChecks: HealthCheck[] = value
    ? Array.isArray(value)
      ? value
      : [value]
    : [
        {
          name: "Main",
          url: appUrl.trim() ? (/^https?:\/\//i.test(appUrl) ? appUrl : `https://${appUrl}`) : "",
          method: "GET",
          intervalSeconds: 60,
        },
      ];

  const [draft, setDraft] = useState<HealthCheck[] | undefined>(
    value ? (Array.isArray(value) ? value : [value]) : undefined
  );

  const checks: HealthCheck[] = value
    ? Array.isArray(value)
      ? value
      : [value]
    : draft ?? initialChecks;

  const isEnabled = !!value && (Array.isArray(value) ? value.length > 0 : true);

  function updateCheck(index: number, next: HealthCheck) {
    const updated = checks.map((c, i) => (i === index ? next : c));
    setDraft(updated);
    if (isEnabled) onChange(updated.length === 1 && !Array.isArray(value) ? updated[0] : updated);
  }

  function addCheck() {
    const nextCheck: HealthCheck = {
      name: `Service ${checks.length + 1}`,
      url: "",
      method: "GET",
      intervalSeconds: 60,
    };
    const updated = [...checks, nextCheck];
    setDraft(updated);
    if (isEnabled) onChange(updated);
  }

  function removeCheck(index: number) {
    if (checks.length <= 1) return;
    const updated = checks.filter((_, i) => i !== index);
    setDraft(updated);
    if (isEnabled) onChange(updated);
  }

  const validations = isEnabled ? checks.map((c) => healthCheckSchema.safeParse(c)) : [];
  const firstInvalid = validations.find((v) => !v.success);

  return (
    <section className="space-y-4" aria-labelledby={`${id}-heading`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <span id={`${id}-heading`} className="text-sm font-semibold text-neutral-900">Health checks</span>
          {checks.length > 1 && (
            <span className="ml-2 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              Composed app ({checks.length} checks)
            </span>
          )}
        </div>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="text-xs font-normal text-neutral-500">{isEnabled ? "On" : "Off"}</span>
          <Switch
            as="input"
            type="checkbox"
            aria-label="Health check for this app"
            checked={isEnabled}
            onChange={(checked: boolean) => {
              if (checked) {
                onChange(checks.length === 1 && !Array.isArray(value) ? checks[0] : checks);
              } else {
                setDraft(checks);
                onChange(undefined);
              }
            }}
            className="toggle toggle-sm toggle-primary border-neutral-400 bg-neutral-200 text-neutral-500 checked:border-primary checked:bg-primary/10 checked:text-primary cursor-pointer"
          />
        </span>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500">
        Monitor availability for single endpoints or multi-service composed apps (Frontend, API, Worker).
      </p>

      <fieldset disabled={!isEnabled} className="space-y-3.5">
        {checks.map((check, index) => {
          const itemValidation = validations[index];
          const checkId = `${id}-check-${index}`;
          return (
            <div
              key={index}
              className={`rounded-2xl border p-3.5 space-y-3 transition-colors ${
                checks.length > 1 ? "border-neutral-200 bg-neutral-50/70" : "border-neutral-100 bg-transparent p-0"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-1 items-center gap-2">
                  <input
                    disabled={!isEnabled}
                    type="text"
                    value={check.name ?? ""}
                    placeholder={`Service name (e.g. ${index === 0 ? "Web UI" : index === 1 ? "Backend API" : "Worker"})`}
                    onChange={(e) => updateCheck(index, { ...check, name: e.target.value })}
                    className="w-full max-w-[200px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-medium text-neutral-800 placeholder:text-neutral-400 hover:border-neutral-200 focus:border-primary focus:bg-white focus:outline-none disabled:cursor-not-allowed"
                  />
                </div>
                {checks.length > 1 && (
                  <Button
                    type="button"
                    disabled={!isEnabled}
                    onClick={() => removeCheck(index)}
                    aria-label={`Remove health check ${index + 1}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <Field>
                <Label htmlFor={index === 0 ? `${id}-url` : `${checkId}-url`} className="mb-1 block text-xs font-medium text-neutral-600">
                  Check URL
                </Label>
                <input
                  id={index === 0 ? `${id}-url` : `${checkId}-url`}
                  type="url"
                  disabled={!isEnabled}
                  value={check.url}
                  placeholder="https://app.example.com/health"
                  onChange={(event) => updateCheck(index, { ...check, url: event.target.value })}
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-neutral-600">
                  Method
                  <select
                    disabled={!isEnabled}
                    value={check.method}
                    onChange={(event) => updateCheck(index, { ...check, method: event.target.value as HealthCheck["method"] })}
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-neutral-600">
                  Interval (seconds)
                  <input
                    disabled={!isEnabled}
                    type="number"
                    min={5}
                    max={86400}
                    step={1}
                    value={check.intervalSeconds || ""}
                    onChange={(event) => updateCheck(index, { ...check, intervalSeconds: event.target.valueAsNumber || 0 })}
                    className={`mt-1 ${inputClass}`}
                  />
                </label>
              </div>

              {itemValidation && !itemValidation.success && (
                <p role="alert" className="text-xs text-rose-600">
                  {itemValidation.error.errors[0]?.message}
                </p>
              )}
            </div>
          );
        })}

        {isEnabled && (
          <Button
            type="button"
            onClick={addCheck}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-neutral-300 py-2 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add composed service check
          </Button>
        )}
      </fieldset>

      {firstInvalid && !firstInvalid.success && (
        <p role="alert" className="text-xs text-rose-600">{firstInvalid.error.errors[0]?.message}</p>
      )}

      <p className="text-[11px] leading-relaxed text-neutral-400">
        {checks.length > 1
          ? "All composed service endpoints must return a successful response (2xx) for the app to be considered healthy. Failed checks disable app launch."
          : "A successful response enables launch. Failed checks gray out the app. POST sends an empty body."}
      </p>
    </section>
  );
}
