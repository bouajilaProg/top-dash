"use client";

import { useState, useCallback, useEffect } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import type { AppIcon } from "@/static/MockData";
import { X } from "lucide-react";
import AppHealthSettings from "./AppHealthSettings";
import { healthCheckSchema, type HealthCheck } from "@/lib/health-check";
import AppAppearance from "./AppAppearance";
import { validateTarget } from "@/lib/validate";
import { addApp } from "@actions/appModule";

type Protocol = "https://" | "http://" | "";

export default NiceModal.create(({ onAdded }: { onAdded: () => void }) => {
  const modal = useModal();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [protocol, setProtocol] = useState<Protocol>("https://");
  const [selectedIcon, setSelectedIcon] = useState<AppIcon>({ type: "favicon", url: "" });
  const [selectedColor, setSelectedColor] = useState("#0ea5e9");
  const [healthCheck, setHealthCheck] = useState<HealthCheck | undefined>(undefined);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fullUrl = protocol + domain;

  const urlCheck = validateTarget(protocol, domain);
  const submitDisabled = submitting || !name.trim() || !urlCheck.ok || (!!healthCheck && !healthCheckSchema.safeParse(healthCheck).success);

  const handleClose = useCallback(() => {
    modal.remove();
  }, [modal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  const handleSubmit = useCallback(async () => {
    setError("");
    if (!urlCheck.ok) {
      setError(urlCheck.error || "Invalid URL");
      return;
    }
    setSubmitting(true);

    const formData = new FormData();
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
      const result = await addApp(formData);
      if (result.success) {
        onAdded();
        handleClose();
      } else {
        setError(result.error || "Failed to add app");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }, [name, fullUrl, selectedIcon, selectedColor, healthCheck, urlCheck, onAdded, handleClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={handleClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-black/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-black/5 px-6 py-4">
          <h2 className="text-lg font-semibold text-neutral-900">Add App</h2>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Error */}
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="space-y-5">
            {/* Name */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My App"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-primary"
              />
            </div>

            {/* URL with protocol selector */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                URL
              </label>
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

        {/* Footer */}
        <div className="flex shrink-0 justify-end border-t border-black/5 px-6 py-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitDisabled}
            className="rounded-lg bg-neutral-900 px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            {submitting ? "Adding..." : "Add App"}
          </button>
        </div>
      </div>
    </div>
  );
});
