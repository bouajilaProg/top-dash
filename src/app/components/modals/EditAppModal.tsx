"use client";

import { useState, useCallback, useEffect } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { X } from "lucide-react";
import type { App } from "@/static/MockData";
import AppHealthSettings from "./AppHealthSettings";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";
import AppAppearance from "./AppAppearance";
import { validateTarget } from "@/lib/validate";
import { updateApp } from "@actions/appModule";

type Protocol = "https://" | "http://" | "";

function inferInitial(url: string): { protocol: Protocol; domain: string } {
  if (url.startsWith("https://")) return { protocol: "https://", domain: url.slice(8) };
  if (url.startsWith("http://")) return { protocol: "http://", domain: url.slice(7) };
  return { protocol: "", domain: url };
}

export default NiceModal.create(({ app, onEdited }: { app: App; onEdited: () => void }) => {
  const modal = useModal();
  const [name, setName] = useState(app.name);
  const initial = inferInitial(app.url);
  const [protocol, setProtocol] = useState<Protocol>(initial.protocol);
  const [domain, setDomain] = useState(initial.domain);
  const [selectedIcon, setSelectedIcon] = useState<App["icon"]>(app.icon);
  const [selectedColor, setSelectedColor] = useState(app.bgColor || "#0ea5e9");
  const [healthCheck, setHealthCheck] = useState<HealthCheck | undefined>(app.healthCheck);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fullUrl = protocol + domain;

  const urlCheck = validateTarget(protocol, domain);
  const submitDisabled = submitting || !name.trim() || !urlCheck.ok || (!!healthCheck && !healthCheckSchema.safeParse(healthCheck).success);

  const handleClose = useCallback(() => {
    modal.remove();
  }, [modal]);

  const handleSubmit = useCallback(async () => {
    setError("");
    if (!urlCheck.ok) {
      setError(urlCheck.error || "Invalid URL");
      return;
    }
    setSubmitting(true);

    const formData = new FormData();
    formData.append("id", app.id);
    formData.append("name", name);
    formData.append("url", fullUrl);
    formData.append("iconType", selectedIcon.type);
    if (selectedIcon.type === "icon") formData.append("iconName", selectedIcon.name);
    formData.append("bgColor", selectedColor);
    formData.append("healthCheckEnabled", String(!!healthCheck));
    if (healthCheck) {
      formData.append("healthCheckUrl", healthCheck.url);
      formData.append("healthCheckMethod", healthCheck.method);
      formData.append("healthCheckInterval", String(healthCheck.intervalSeconds));
    }

    try {
      const result = await updateApp(formData);
      if (result.success) {
        onEdited();
        handleClose();
      } else {
        setError(result.error || "Failed to update app");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }, [app.id, name, fullUrl, selectedIcon, selectedColor, healthCheck, urlCheck, onEdited, handleClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-black/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-black/5 px-6 py-4">
          <h2 className="text-lg font-semibold text-neutral-900">Edit App</h2>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>
          )}

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My App"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">URL</label>
              <div className="flex gap-2">
                <select
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value as Protocol)}
                  className="shrink-0 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 outline-none transition-colors focus:border-primary"
                >
                  <option value="https://">https://</option>
                  <option value="http://">http://</option>
                  <option value="">none</option>
                </select>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="example.com or 192.168.1.1"
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-primary"
                />
              </div>
              {domain.trim() && !urlCheck.ok && (
                <p className="mt-1.5 text-xs text-red-500">{urlCheck.error}</p>
              )}
            </div>

            <AppAppearance icon={selectedIcon} appUrl={urlCheck.ok ? fullUrl : ""} color={selectedColor}
              onIconChange={setSelectedIcon} onColorChange={setSelectedColor} />
            <AppHealthSettings value={healthCheck} onChange={setHealthCheck} appUrl={fullUrl} />
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-black/5 px-6 py-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitDisabled}
            className="rounded-lg bg-neutral-900 px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
});
