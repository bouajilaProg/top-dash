"use server";

import { z } from "zod";
import { validateUrlString } from "@/lib/validate";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";
import { type App } from "@/static/MockData";
import { readApps, writeApps } from "./shared";

const updateAppSchema = z.object({
  id: z.string({ required_error: "ID is required" }).min(1, "ID is required"),
  name: z.string({ required_error: "Name is required" }).min(1, "Name is required"),
  url: z.string({ required_error: "URL or host is required" }).min(1, "URL or host is required").refine(
    (val) => validateUrlString(val).ok,
    (val) => ({ message: validateUrlString(val).error ?? "Invalid URL" })
  ),
  iconName: z.string({ required_error: "Invalid icon selection" }).refine(
    (val) => PRESELECTED_ICONS.includes(val),
    "Invalid icon selection"
  ),
  bgColor: z.string({ required_error: "Invalid color selection" }).refine(
    (val) => PRESET_COLORS.includes(val),
    "Invalid color selection"
  ),
});

export async function updateApp(formData: FormData): Promise<{ success: boolean; error?: string; app?: App }> {
  const parseResult = updateAppSchema.safeParse({
    id: formData.get("id")?.toString(),
    name: formData.get("name")?.toString(),
    url: formData.get("url")?.toString(),
    iconName: formData.get("iconName")?.toString(),
    bgColor: formData.get("bgColor")?.toString(),
  });

  if (!parseResult.success) {
    const firstError = parseResult.error.errors[0]?.message ?? "Validation failed";
    return { success: false, error: firstError };
  }

  const { id, name, url, iconName, bgColor } = parseResult.data;

  const apps = await readApps();
  const idx = apps.findIndex((a) => a.id === id);
  if (idx === -1) return { success: false, error: "App not found" };

  apps[idx] = { ...apps[idx], name, url, icon: { type: "icon", name: iconName }, bgColor };
  await writeApps(apps);

  return { success: true, app: apps[idx] };
}
