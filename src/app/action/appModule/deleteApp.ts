"use server";

import { z } from "zod";
import { readApps, writeApps } from "./shared";

const deleteAppSchema = z.object({
  id: z.string({ required_error: "ID is required" }).min(1, "ID is required"),
});

export async function deleteApp(formData: FormData): Promise<{ success: boolean; error?: string }> {
  const parseResult = deleteAppSchema.safeParse({
    id: formData.get("id")?.toString(),
  });

  if (!parseResult.success) {
    const firstError = parseResult.error.errors[0]?.message ?? "Validation failed";
    return { success: false, error: firstError };
  }

  const { id } = parseResult.data;

  const apps = await readApps();
  const filtered = apps.filter((a) => a.id !== id);

  if (filtered.length === apps.length) {
    return { success: false, error: "App not found" };
  }

  await writeApps(filtered);
  return { success: true };
}
