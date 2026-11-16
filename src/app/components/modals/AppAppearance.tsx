"use client";

import { Globe } from "lucide-react";
import { appIconComponents } from "@/lib/icon-components";
import type { AppIcon } from "@/static/MockData";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";
import AppIconView from "../AppIconView";

export default function AppAppearance({ icon, appUrl, color, onIconChange, onColorChange }: {
  icon: AppIcon; appUrl: string; color: string;
  onIconChange: (icon: AppIcon) => void; onColorChange: (color: string) => void;
}) {
  return (
    <>
      <div>
        <h3 className="mb-2 text-sm font-medium text-neutral-700">Icon</h3>
        <div className="mb-3 flex items-center gap-3">
          <div style={{ backgroundColor: color }} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-white" aria-label="App icon preview">
            <AppIconView icon={icon} appUrl={appUrl} className="h-8 w-8" />
          </div>
          <button type="button" aria-pressed={icon.type === "favicon"}
            onClick={() => onIconChange({ type: "favicon", url: "" })}
            className={`rounded-lg border px-3 py-2 text-sm ${icon.type === "favicon" ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-700"}`}>
            Use site favicon
          </button>
        </div>
        <p className="mb-3 text-xs text-neutral-500">Automatically loads the site’s favicon. If unavailable, a globe appears. Or choose an icon below.</p>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {PRESELECTED_ICONS.map((name) => {
            const Icon = appIconComponents[name] ?? Globe;
            const selected = icon.type === "icon" && icon.name === name;
            return (
              <button key={name} type="button" aria-label={name} aria-pressed={selected}
                onClick={() => onIconChange({ type: "icon", name })}
                className="flex h-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 transition-all hover:bg-neutral-200"
                style={selected ? { color, boxShadow: `0 0 0 2px ${color}` } : undefined}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-medium text-neutral-700">Background Color</h3>
        <div className="flex flex-wrap gap-3">
          {PRESET_COLORS.map((preset) => (
            <button key={preset} type="button" onClick={() => onColorChange(preset)}
              aria-label={`Background ${preset}`} aria-pressed={color === preset}
              className={`h-9 w-9 rounded-full transition-all ${color === preset ? "ring-2 ring-neutral-900 scale-110" : "hover:scale-105"}`}
              style={{ backgroundColor: preset }} />
          ))}
        </div>
      </div>
    </>
  );
}
