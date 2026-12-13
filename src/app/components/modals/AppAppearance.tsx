"use client";

import Icon from "@cloudscape-design/components/icon";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import { RadioGroup, Radio } from "@headlessui/react";
import { ImageIcon } from "lucide-react";
import { appIconComponents } from "@/lib/icon-components";
import type { AppIcon } from "@/static/MockData";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";

export default function AppAppearance({ icon, color, imageUrlError, onIconChange, onColorChange }: {
  icon: AppIcon; color: string; imageUrlError?: string;
  onIconChange: (icon: AppIcon) => void; onColorChange: (color: string) => void;
}) {
  return (
    <section className="space-y-4 border-t border-base-content/15 pt-6" aria-label="Appearance">
      <h3 className="text-sm font-semibold text-base-content">Appearance</h3>
      <RadioGroup
        value={icon.type}
        onChange={(val) => {
          if (val === "favicon") onIconChange({ type: "favicon", url: "" });
          if (val === "icon") onIconChange({ type: "icon", name: "Globe" });
          if (val === "image") onIconChange({ type: "image", url: "" });
        }}
        aria-label="Icon source"
        className="grid grid-cols-2 gap-2 lg:grid-cols-3"
      >
        <Radio
          value="favicon"
          aria-label="Site favicon"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-base-content/20 p-3 text-left transition-colors hover:bg-base-200 data-[checked]:border-primary data-[checked]:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span style={{ backgroundColor: color }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white">
            <Icon name="globe" />
          </span>
          <span><span className="block text-xs font-medium text-base-content">Site favicon</span><span className="mt-0.5 block text-[10px] text-base-content/70">Automatic · default</span></span>
        </Radio>
        <Radio
          value="icon"
          aria-label="Icon pack"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-base-content/20 p-3 text-left transition-colors hover:bg-base-200 data-[checked]:border-primary data-[checked]:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-300 text-base-content/80"><Icon name="grid-view" /></span>
          <span><span className="block text-xs font-medium text-base-content">Icon pack</span><span className="mt-0.5 block text-[10px] text-base-content/70">Choose your own</span></span>
        </Radio>
        <Radio
          value="image"
          aria-label="Image URL"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-base-content/20 p-3 text-left transition-colors hover:bg-base-200 data-[checked]:border-primary data-[checked]:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-300 text-base-content/80"><ImageIcon size={16} aria-hidden="true" /></span>
          <span className="text-xs font-medium text-base-content">Image URL</span>
        </Radio>
      </RadioGroup>
      {icon.type === "image" && (
        <FormField label="Icon image URL" errorText={imageUrlError}>
          <Input value={icon.url} inputMode="url" ariaRequired placeholder="https://example.com/icon.svg"
            onChange={({ detail }) => onIconChange({ type: "image", url: detail.value })} />
        </FormField>
      )}
      {icon.type === "favicon" && <p className="text-xs leading-relaxed text-base-content/70">Uses the website’s favicon, with a default app icon if unavailable.</p>}
      {icon.type === "icon" && (
        <RadioGroup
          value={icon.name}
          onChange={(name) => onIconChange({ type: "icon", name })}
          className="grid grid-cols-5 gap-2 sm:grid-cols-6"
          aria-label="Icon pack"
        >
          {PRESELECTED_ICONS.map((name) => {
            const PackIcon = appIconComponents[name];
            const selected = icon.name === name;
            return (
              <Radio
                key={name}
                value={name}
                aria-label={name}
                title={name}
                className="flex h-10 cursor-pointer items-center justify-center rounded-xl border border-transparent bg-base-200 text-base-content/70 transition-colors hover:bg-base-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary data-[checked]:border-current"
                style={selected ? { color, backgroundColor: `${color}12`, borderColor: color } : undefined}
              >
                {PackIcon ? <PackIcon className="h-5 w-5" aria-hidden="true" /> : <Icon name="globe" />}
              </Radio>
            );
          })}
        </RadioGroup>
      )}
      <div>
        <h4 className="mb-2.5 text-xs font-medium text-base-content/80">Background color</h4>
        <RadioGroup value={color} onChange={onColorChange} className="flex flex-wrap gap-2.5" aria-label="Background color">
          {PRESET_COLORS.map((preset) => (
            <Radio
              key={preset}
              value={preset}
              aria-label={`Background ${preset}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-base-content focus-visible:ring-offset-2 data-[checked]:ring-2 data-[checked]:ring-base-content data-[checked]:ring-offset-2"
              style={{ backgroundColor: preset }}
            >
              {color === preset && <Icon name="check" />}
            </Radio>
          ))}
        </RadioGroup>
      </div>
    </section>
  );
}
