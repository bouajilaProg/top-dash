"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { validateUrlString } from "@/lib/validate";
import { PRESELECTED_ICONS, PRESET_COLORS } from "@/static/COSTANTS";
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
  if (!(await requireUser())) {
    return { success: false, error: "Not authenticated" };
  }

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

  const database = await db();
  const result = await database
    .update(apps)
    .set({
      name,
      url,
      iconType: "icon",
      iconName,
      iconUrl: null,
      bgColor,
    })
    .where(eq(apps.id, id));

  if (result.rowsAffected === 0) {
    return { success: false, error: "App not found" };
  }

  const [row] = await database.select().from(apps).where(eq(apps.id, id));
  if (!row) return { success: false, error: "App not found" };

  return { success: true, app: toApp(row) };
}
