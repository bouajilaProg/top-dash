"use client";

import { useId, useState, type FormEvent } from "react";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import { TabGroup, TabList, Tab, TabPanels, TabPanel } from "@headlessui/react";
import type { App, AppIcon } from "@/static/MockData";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";
import { parseHttpUrl } from "@/lib/app-icons";
import { validateUrlString } from "@/lib/validate";
import { addApp, updateApp } from "@actions/appModule";
import AppAppearance from "./AppAppearance";
import AppHealthSettings from "./AppHealthSettings";
import AppIconView from "../AppIconView";
import ModalDialog from "./ModalDialog";
import { openModal } from "./modals";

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
  const existingImage = icon.type === "image" && app?.icon.type === "image" && app.icon.url === icon.url;
  const imageUrl = icon.type === "image" ? icon.url.trim() : "";
  const validImageUrl = existingImage || (imageUrl.length <= 4096 && !!parseHttpUrl(imageUrl));
  const imageUrlError = imageUrl && !validImageUrl ? "Enter a valid HTTP or HTTPS image URL" : undefined;
  const checksArray = Array.isArray(healthChecks)
    ? healthChecks
    : healthChecks
    ? [healthChecks]
    : undefined;
  const isEnabled = !!checksArray && checksArray.length > 0;
  const validHealth = !isEnabled || checksArray.every((c) => healthCheckSchema.safeParse(c).success);
  const valid = !!name.trim() && urlCheck.ok && validHealth && (icon.type !== "image" || validImageUrl);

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
    if (icon.type === "image" && !existingImage) form.set("iconUrl", imageUrl);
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
    <ModalDialog title={app ? "Edit app" : "Add app"} onClose={onClose} busy={busy} wide>
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 md:grid-cols-[200px_minmax(0,1fr)]">
          <aside className="flex items-center gap-4 border-b border-base-content/15 bg-base-200 px-6 py-6 md:flex-col md:border-b-0 md:border-r md:py-8 md:text-center">
            <div style={{ backgroundColor: color }} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[22px] text-white shadow-lg shadow-black/10 md:h-24 md:w-24">
              <AppIconView icon={icon.type === "image" && !existingImage
                ? { type: "image", url: validImageUrl ? imageUrl : "" }
                : icon} appUrl={urlCheck.ok ? url : ""} className="h-12 w-12" />
            </div>
            <div className="min-w-0 md:w-full">
              <p className="break-words text-sm font-medium">{name.trim() || "Your app"}</p>
              <p className="mt-1 break-all text-xs leading-relaxed text-base-content/70">{url.trim() || "example.com"}</p>

            </div>
          </aside>
          <fieldset disabled={busy} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {error && <div role="alert"><Alert type="error">{error}</Alert></div>}
            <TabGroup className="flex min-h-0 flex-1 flex-col">
              <TabList className="flex gap-6 border-b border-base-content/15 px-6 pt-3 text-xs font-medium">
                <Tab className="flex cursor-pointer items-center gap-1.5 pb-2.5 outline-none transition-colors border-b-2 border-transparent text-base-content/70 data-[selected]:border-base-content data-[selected]:text-base-content hover:text-base-content/85 focus-visible:text-base-content">
                  <span>UI & Details</span>
                </Tab>
                <Tab className="flex cursor-pointer items-center gap-1.5 pb-2.5 outline-none transition-colors border-b-2 border-transparent text-base-content/70 data-[selected]:border-base-content data-[selected]:text-base-content hover:text-base-content/85 focus-visible:text-base-content">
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
                    <FormField label="App name" controlId={`${id}-name`}>
                      <Input value={name} onChange={({ detail }) => setName(detail.value)} ariaRequired disabled={busy} placeholder="My app" />
                    </FormField>
                    <FormField label="Website URL" controlId={`${id}-url`} errorText={url.trim() && !urlCheck.ok ? urlCheck.error : undefined}>
                      <Input inputMode="url" value={url} onChange={({ detail }) => setUrl(detail.value)} ariaRequired disabled={busy} placeholder="https://example.com" />
                    </FormField>
                  </section>
                  <AppAppearance icon={icon} color={color} imageUrlError={imageUrlError} onIconChange={setIcon} onColorChange={setColor} />
                </TabPanel>
                <TabPanel unmount={false} className="focus:outline-none">
                  <AppHealthSettings value={healthChecks} onChange={setHealthChecks} appUrl={url} />
                </TabPanel>
              </TabPanels>
            </TabGroup>
          </fieldset>
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-base-content/15 bg-base-100 px-6 py-4">
          <div>{app && <Button formAction="none" disabled={busy} onClick={() => {
            openModal("delete-app-modal", { app, onDeleted: () => { onSaved(); onClose(); } });
          }} iconName="remove">
            Delete app
          </Button>}</div>
          <div className="flex items-center gap-2">
            <Button formAction="none" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button formAction="submit" disabled={!valid} loading={busy} variant="primary">
              {busy ? "Saving…" : app ? "Save changes" : "Add app"}
            </Button>
          </div>
        </footer>
      </form>
    </ModalDialog>
  );
}
