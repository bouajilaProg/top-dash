"use server";

import { eq } from "drizzle-orm";
import { healthCheckFromForm, healthChecksFromForm, healthCheckSchema } from "@/lib/health-check";
import { z } from "zod";
import { getFaviconUrl, iconSelectionFromForm, iconSelectionSchema } from "@/lib/app-icons";
import { validateUrlString } from "@/lib/validate";
import { PRESET_COLORS } from "@/static/COSTANTS";
import { type App } from "@/static/MockData";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { toApp } from "@/db/apps";
import { requireUser } from "@/lib/auth";

const updateAppSchema = z.object({
  id: z.string({ required_error: "ID is required" }).min(1, "ID is required"),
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

export async function updateApp(formData: FormData): Promise<{ success: boolean; error?: string; app?: App }> {
  if (!(await requireUser())) {
    return { success: false, error: "Not authenticated" };
  }

  const parseResult = updateAppSchema.safeParse({
    id: formData.get("id")?.toString(),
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

  const { id, name, url, icon: selection, bgColor, healthCheck, healthChecks: inputChecks } = parseResult.data;
  const healthChecks = inputChecks ?? (healthCheck ? [healthCheck] : undefined);

  const database = await db();
  const [existing] = await database.select().from(apps).where(eq(apps.id, id));
  if (!existing) return { success: false, error: "App not found" };
  if (selection.iconType === "image" && !selection.iconUrl && existing.iconType !== "image") {
    return { success: false, error: "Enter an image URL" };
  }
  const result = await database
    .update(apps)
    .set({
      name,
      url,
      iconType: selection.iconType,
      iconName: selection.iconType === "icon" ? selection.iconName : null,
      iconUrl: selection.iconType === "image" ? selection.iconUrl ?? existing.iconUrl
        : selection.iconType === "favicon" ? getFaviconUrl(url) : null,
      bgColor,
      healthCheckUrl: healthChecks?.[0]?.url ?? null,
      healthCheckMethod: healthChecks?.[0]?.method ?? "GET",
      healthCheckInterval: healthChecks?.[0]?.intervalSeconds ?? 60,
      healthChecks: healthChecks && healthChecks.length > 0 ? JSON.stringify(healthChecks) : null,
    })
    .where(eq(apps.id, id));

  if (result.rowsAffected === 0) {
    return { success: false, error: "App not found" };
  }

  const [row] = await database.select().from(apps).where(eq(apps.id, id));
  if (!row) return { success: false, error: "App not found" };

  return { success: true, app: toApp(row) };
}
