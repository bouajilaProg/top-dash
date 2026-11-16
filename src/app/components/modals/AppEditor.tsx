"use client";

import { useId, useState, type FormEvent } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Field, Label, Input, Description, Button, TabGroup, TabList, Tab, TabPanels, TabPanel } from "@headlessui/react";
import type { App, AppIcon } from "@/static/MockData";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";
import { validateUrlString } from "@/lib/validate";
import { addApp, updateApp } from "@actions/appModule";
import AppAppearance from "./AppAppearance";
import AppHealthSettings from "./AppHealthSettings";
import AppIconView from "../AppIconView";
import ModalDialog from "./ModalDialog";
import { openModal } from "./modals";

const inputClass = "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-primary focus:ring-2 focus:ring-primary/10";

export default function AppEditor({ app, onSaved, onClose }: { app?: App; onSaved: () => void; onClose: () => void }) {
  const id = useId();
  const [name, setName] = useState(app?.name ?? "");
  const [url, setUrl] = useState(app?.url ?? "");
  const [icon, setIcon] = useState<AppIcon>(app?.icon ?? { type: "favicon", url: "" });
  const [color, setColor] = useState(app?.bgColor ?? "#0ea5e9");
  const initialChecks: HealthCheck | HealthCheck[] | undefined = app?.healthChecks ?? app?.healthCheck;
  const [healthChecks, setHealthChecks] = useState<HealthCheck | HealthCheck[] | undefined>(initialChecks);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const urlCheck = validateUrlString(url);
  const checksArray = Array.isArray(healthChecks)
    ? healthChecks
    : healthChecks
    ? [healthChecks]
    : undefined;
  const isEnabled = !!checksArray && checksArray.length > 0;
  const validHealth = !isEnabled || checksArray.every((c) => healthCheckSchema.safeParse(c).success);
  const valid = !!name.trim() && urlCheck.ok && validHealth;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) return;
    setError("");
    setBusy(true);
    const form = new FormData();
    if (app) form.set("id", app.id);
    form.set("name", name.trim());
    form.set("url", url.trim());
    form.set("iconType", icon.type);
    if (icon.type === "icon") form.set("iconName", icon.name);
    form.set("bgColor", color);
    form.set("healthCheckEnabled", String(isEnabled));
    if (isEnabled && checksArray && checksArray.length > 0) {
      form.set("healthChecks", JSON.stringify(checksArray));
      form.set("healthCheckUrl", checksArray[0].url);
      form.set("healthCheckMethod", checksArray[0].method);
      form.set("healthCheckInterval", String(checksArray[0].intervalSeconds));
    }
    try {
      const result = await (app ? updateApp(form) : addApp(form));
      if (!result.success) { setError(result.error || "Could not save app. Please try again."); return; }
      onSaved();
      onClose();
    } catch {
      setError("Could not save app. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <ModalDialog title={app ? "Edit app" : "Add app"} description="Your shortcut, just the way you want it." onClose={onClose} busy={busy} wide>
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 md:grid-cols-[200px_minmax(0,1fr)]">
          <aside className="flex items-center gap-4 border-b border-neutral-100 bg-neutral-50 px-6 py-6 md:flex-col md:border-b-0 md:border-r md:py-8 md:text-center">
            <div style={{ backgroundColor: color }} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[22px] text-white shadow-lg shadow-black/10 md:h-24 md:w-24">
              <AppIconView icon={icon} appUrl={urlCheck.ok ? url : ""} className="h-12 w-12" />
            </div>
            <div className="min-w-0 md:w-full">
              <p className="break-words text-sm font-medium">{name.trim() || "Your app"}</p>
              <p className="mt-1 break-all text-xs leading-relaxed text-neutral-500">{url.trim() || "example.com"}</p>
              <span className="mt-3 inline-block rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[10px] font-medium text-neutral-500">Live preview</span>
            </div>
          </aside>
          <fieldset disabled={busy} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {error && <p role="alert" className="mx-6 mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <TabGroup className="flex min-h-0 flex-1 flex-col">
              <TabList className="flex gap-6 border-b border-neutral-100 px-6 pt-3 text-xs font-medium">
                <Tab className="flex cursor-pointer items-center gap-1.5 pb-2.5 outline-none transition-colors border-b-2 border-transparent text-neutral-500 data-[selected]:border-neutral-900 data-[selected]:text-neutral-900 hover:text-neutral-700 focus-visible:text-neutral-900">
                  <span>UI & Details</span>
                </Tab>
                <Tab className="flex cursor-pointer items-center gap-1.5 pb-2.5 outline-none transition-colors border-b-2 border-transparent text-neutral-500 data-[selected]:border-neutral-900 data-[selected]:text-neutral-900 hover:text-neutral-700 focus-visible:text-neutral-900">
                  <span>Health check</span>
                  {isEnabled && (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-label="Health check enabled" />
                  )}
                </Tab>
              </TabList>
              <TabPanels className="flex-1 overflow-y-auto p-6">
                <TabPanel unmount={false} className="space-y-4 focus:outline-none">
                  <section className="space-y-3" aria-labelledby={`${id}-general`}>
                    <h3 id={`${id}-general`} className="text-sm font-semibold">General</h3>
                    <Field>
                      <Label htmlFor={`${id}-name`} className="mb-1 block text-xs font-medium text-neutral-600">App name</Label>
                      <Input id={`${id}-name`} value={name} onChange={(event) => setName(event.target.value)} required placeholder="My app" className={inputClass} />
                    </Field>
                    <Field>
                      <Label htmlFor={`${id}-url`} className="mb-1 block text-xs font-medium text-neutral-600">Website URL</Label>
                      <Input id={`${id}-url`} inputMode="url" value={url} onChange={(event) => setUrl(event.target.value)} required placeholder="https://example.com"
                        aria-invalid={!!url.trim() && !urlCheck.ok} aria-describedby={url.trim() && !urlCheck.ok ? `${id}-url-error` : undefined} className={inputClass} />
                      {url.trim() && !urlCheck.ok && <Description as="p" id={`${id}-url-error`} className="mt-1 text-xs text-rose-600">{urlCheck.error}</Description>}
                    </Field>
                  </section>
                  <AppAppearance icon={icon} appUrl={urlCheck.ok ? url : ""} color={color} onIconChange={setIcon} onColorChange={setColor} />
                </TabPanel>
                <TabPanel unmount={false} className="focus:outline-none">
                  <AppHealthSettings value={healthChecks} onChange={setHealthChecks} appUrl={url} />
                </TabPanel>
              </TabPanels>
            </TabGroup>
          </fieldset>
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-100 bg-white px-6 py-4">
          <div>{app && <Button type="button" disabled={busy} onClick={() => {
            openModal("delete-app-modal", { app, onDeleted: () => { onSaved(); onClose(); } });
          }} className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">Delete app</span><span className="sr-only sm:hidden">Delete app</span>
          </Button>}</div>
          <div className="flex items-center gap-2">
            <Button type="button" disabled={busy} onClick={onClose} className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Cancel</Button>
            <Button type="submit" disabled={busy || !valid} className="flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {busy && <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
              {busy ? "Saving…" : app ? "Save changes" : "Add app"}
            </Button>
          </div>
        </footer>
      </form>
    </ModalDialog>
  );
}
