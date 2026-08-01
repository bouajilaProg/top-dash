"use server";

import { z } from "zod";
import { validateUrlString } from "@/lib/validate";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";
import { type App } from "@/static/MockData";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { toAppRow } from "@/db/apps";
import { requireUser } from "@/lib/auth";

const addAppSchema = z.object({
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

export async function addApp(formData: FormData): Promise<{ success: boolean; error?: string; app?: App }> {
  if (!(await requireUser())) {
    return { success: false, error: "Not authenticated" };
  }

  const parseResult = addAppSchema.safeParse({
    name: formData.get("name")?.toString(),
    url: formData.get("url")?.toString(),
    iconName: formData.get("iconName")?.toString(),
    bgColor: formData.get("bgColor")?.toString(),
  });

  if (!parseResult.success) {
    const firstError = parseResult.error.errors[0]?.message ?? "Validation failed";
    return { success: false, error: firstError };
  }

  const { name, url, iconName, bgColor } = parseResult.data;

  const database = await db();
  const positions = await database.select({ position: apps.position }).from(apps);
  const maxPosition =
    positions.length > 0 ? Math.max(...positions.map((a) => a.position)) : -1;

  const newApp: App = {
    id: crypto.randomUUID(),
    name,
    icon: { type: "icon", name: iconName },
    url,
    position: maxPosition + 1,
    bgColor,
  };

  await database.insert(apps).values(toAppRow(newApp));

  return { success: true, app: newApp };
}
