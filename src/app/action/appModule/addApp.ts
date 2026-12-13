"use server";

import { healthCheckFromForm, healthChecksFromForm, healthCheckSchema } from "@/lib/health-check";
import { z } from "zod";
import { getFaviconUrl, iconSelectionFromForm, iconSelectionSchema } from "@/lib/app-icons";
import { validateUrlString } from "@/lib/validate";
import { PRESET_COLORS } from "@/static/COSTANTS";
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
  icon: iconSelectionSchema,
  healthCheck: healthCheckSchema.optional(),
  healthChecks: z.array(healthCheckSchema).optional(),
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
    icon: iconSelectionFromForm(formData),
    healthCheck: healthCheckFromForm(formData),
    healthChecks: healthChecksFromForm(formData),
    bgColor: formData.get("bgColor")?.toString(),
  });

  if (!parseResult.success) {
    const firstError = parseResult.error.errors[0]?.message ?? "Validation failed";
    return { success: false, error: firstError };
  }

  const { name, url, icon: selection, bgColor, healthCheck, healthChecks: inputChecks } = parseResult.data;
  const healthChecks = inputChecks ?? (healthCheck ? [healthCheck] : undefined);

  if (selection.iconType === "image" && !selection.iconUrl) return { success: false, error: "Enter an image URL" };

  const database = await db();
  const positions = await database.select({ position: apps.position }).from(apps);
  const maxPosition =
    positions.length > 0 ? Math.max(...positions.map((a) => a.position)) : -1;

  const newApp: App = {
    id: crypto.randomUUID(),
    name,
    icon: selection.iconType === "icon"
      ? { type: "icon", name: selection.iconName! }
      : selection.iconType === "image"
        ? { type: "image", url: selection.iconUrl! }
        : { type: "favicon", url: getFaviconUrl(url) ?? "" },
    url,
    position: maxPosition + 1,
    bgColor,
    ...(healthChecks && healthChecks.length > 0 ? { healthCheck: healthChecks[0], healthChecks } : {}),
  };

  await database.insert(apps).values(toAppRow(newApp));

  return { success: true, app: newApp };
}
