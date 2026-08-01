"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { requireUser } from "@/lib/auth";

const deleteAppSchema = z.object({
  id: z.string({ required_error: "ID is required" }).min(1, "ID is required"),
});

export async function deleteApp(formData: FormData): Promise<{ success: boolean; error?: string }> {
  if (!(await requireUser())) {
    return { success: false, error: "Not authenticated" };
  }

  const parseResult = deleteAppSchema.safeParse({
    id: formData.get("id")?.toString(),
  });

  if (!parseResult.success) {
    const firstError = parseResult.error.errors[0]?.message ?? "Validation failed";
    return { success: false, error: firstError };
  }

  const { id } = parseResult.data;

  const database = await db();
  const result = await database.delete(apps).where(eq(apps.id, id));

  if (result.rowsAffected === 0) {
    return { success: false, error: "App not found" };
  }

  return { success: true };
}
