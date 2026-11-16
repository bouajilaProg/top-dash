"use client";

import { Check, Globe, Shapes } from "lucide-react";
import { RadioGroup, Radio } from "@headlessui/react";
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
      <RadioGroup
        value={icon.type === "favicon" ? "favicon" : "icon"}
        onChange={(val) => {
          if (val === "favicon") onIconChange({ type: "favicon", url: "" });
          else onIconChange({ type: "icon", name: icon.type === "icon" ? icon.name : "Globe" });
        }}
        aria-label="Icon source"
        className="grid grid-cols-2 gap-2"
      >
        <Radio
          value="favicon"
          aria-label="Site favicon"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 p-3 text-left transition-colors hover:bg-neutral-50 data-[checked]:border-primary data-[checked]:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span style={{ backgroundColor: color }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white">
            <AppIconView icon={{ type: "favicon", url: "" }} appUrl={appUrl} className="h-5 w-5" />
          </span>
          <span><span className="block text-xs font-medium text-neutral-900">Site favicon</span><span className="mt-0.5 block text-[10px] text-neutral-500">Automatic · default</span></span>
        </Radio>
        <Radio
          value="icon"
          aria-label="Icon pack"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-200 p-3 text-left transition-colors hover:bg-neutral-50 data-[checked]:border-primary data-[checked]:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600"><Shapes className="h-4 w-4" aria-hidden="true" /></span>
          <span><span className="block text-xs font-medium text-neutral-900">Icon pack</span><span className="mt-0.5 block text-[10px] text-neutral-500">Choose your own</span></span>
        </Radio>
      </RadioGroup>
      {icon.type === "image" && <p className="text-xs text-neutral-500">Your current custom image is selected.</p>}
      {icon.type === "favicon" && <p className="text-xs leading-relaxed text-neutral-500">Uses the website’s favicon, with a default app icon if unavailable.</p>}
      {icon.type === "icon" && (
        <RadioGroup
          value={icon.name}
          onChange={(name) => onIconChange({ type: "icon", name })}
          className="grid grid-cols-5 gap-2 sm:grid-cols-6"
          aria-label="Icon pack"
        >
          {PRESELECTED_ICONS.map((name) => {
            const Icon = appIconComponents[name] ?? Globe;
            const selected = icon.name === name;
            return (
              <Radio
                key={name}
                value={name}
                aria-label={name}
                title={name}
                className="flex h-10 cursor-pointer items-center justify-center rounded-xl border border-transparent bg-neutral-50 text-neutral-500 transition-colors hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary data-[checked]:border-current"
                style={selected ? { color, backgroundColor: `${color}12`, borderColor: color } : undefined}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </Radio>
            );
          })}
        </RadioGroup>
      )}
      <div>
        <h4 className="mb-2.5 text-xs font-medium text-neutral-600">Background color</h4>
        <RadioGroup value={color} onChange={onColorChange} className="flex flex-wrap gap-2.5" aria-label="Background color">
          {PRESET_COLORS.map((preset) => (
            <Radio
              key={preset}
              value={preset}
              aria-label={`Background ${preset}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 data-[checked]:ring-2 data-[checked]:ring-neutral-900 data-[checked]:ring-offset-2"
              style={{ backgroundColor: preset }}
            >
              {color === preset && <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />}
            </Radio>
          ))}
        </RadioGroup>
      </div>
    </section>
  );
}
