"use client";

import { Check, Globe, Shapes } from "lucide-react";
import { appIconComponents } from "@/lib/icon-components";
import type { AppIcon } from "@/static/MockData";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";
import AppIconView from "../AppIconView";

export default function AppAppearance({ icon, appUrl, color, onIconChange, onColorChange }: {
  icon: AppIcon; appUrl: string; color: string;
  onIconChange: (icon: AppIcon) => void; onColorChange: (color: string) => void;
}) {
  return (
    <section className="space-y-4 border-t border-neutral-100 pt-6" aria-label="Appearance">
      <h3 className="text-sm font-semibold text-neutral-900">Appearance</h3>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={icon.type === "favicon"} onClick={() => onIconChange({ type: "favicon", url: "" })}
          className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${icon.type === "favicon" ? "border-primary bg-primary/5" : "border-neutral-200 hover:bg-neutral-50"}`}>
          <span style={{ backgroundColor: color }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white">
            <AppIconView icon={{ type: "favicon", url: "" }} appUrl={appUrl} className="h-5 w-5" />
          </span>
          <span><span className="block text-xs font-medium text-neutral-900">Site favicon</span><span className="mt-0.5 block text-[10px] text-neutral-500">Automatic · default</span></span>
        </button>
        <button type="button" aria-pressed={icon.type === "icon"} onClick={() => onIconChange({ type: "icon", name: icon.type === "icon" ? icon.name : "Globe" })}
          className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${icon.type === "icon" ? "border-primary bg-primary/5" : "border-neutral-200 hover:bg-neutral-50"}`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600"><Shapes className="h-4 w-4" aria-hidden="true" /></span>
          <span><span className="block text-xs font-medium text-neutral-900">Icon pack</span><span className="mt-0.5 block text-[10px] text-neutral-500">Choose your own</span></span>
        </button>
      </div>
      {icon.type === "image" && <p className="text-xs text-neutral-500">Your current custom image is selected.</p>}
      {icon.type === "favicon" && <p className="text-xs leading-relaxed text-neutral-500">Uses the website’s favicon, with a default app icon if unavailable.</p>}
      {icon.type === "icon" && <div className="grid grid-cols-5 gap-2 sm:grid-cols-6" aria-label="Icon pack">
        {PRESELECTED_ICONS.map((name) => {
          const Icon = appIconComponents[name] ?? Globe;
          const selected = icon.name === name;
          return <button key={name} type="button" aria-label={name} title={name} aria-pressed={selected}
            onClick={() => onIconChange({ type: "icon", name })}
            className="flex h-10 items-center justify-center rounded-xl border border-transparent bg-neutral-50 text-neutral-500 transition-colors hover:bg-neutral-100"
            style={selected ? { color, backgroundColor: `${color}12`, borderColor: color } : undefined}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </button>;
        })}
      </div>}
      <div>
        <h4 className="mb-2.5 text-xs font-medium text-neutral-600">Background color</h4>
        <div className="flex flex-wrap gap-2.5">
          {PRESET_COLORS.map((preset) => <button key={preset} type="button" onClick={() => onColorChange(preset)}
            aria-label={`Background ${preset}`} aria-pressed={color === preset}
            className={`flex h-8 w-8 items-center justify-center rounded-full text-white transition-all ${color === preset ? "ring-2 ring-neutral-900 ring-offset-2" : "hover:scale-110"}`}
            style={{ backgroundColor: preset }}>
            {color === preset && <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />}
          </button>)}
        </div>
      </div>
    </section>
  );
}
