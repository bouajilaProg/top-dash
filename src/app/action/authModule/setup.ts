"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { createSession, getUserCount, hashPassword } from "@/lib/auth";

export interface AuthState {
  error?: string;
}

const setupSchema = z
  .object({
    name: z
      .string({ required_error: "Name is required" })
      .trim()
      .min(1, "Name is required")
      .max(64, "Name must be 64 characters or less"),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be 128 characters or less"),
    confirmPassword: z.string({
      required_error: "Please confirm your password",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function setupUser(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if ((await getUserCount()) > 0) {
    return { error: "Setup has already been completed" };
  }

  const parsed = setupSchema.safeParse({
    name: formData.get("name"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { name, password } = parsed.data;

  const database = await db();
  await database.insert(users).values({
    id: crypto.randomUUID(),
    name,
    passwordHash: await hashPassword(password),
    createdAt: new Date(),
  });

  const [user] = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.name, name));

  if (!user) {
    return { error: "Failed to create account" };
  }

  await createSession(user.id);
  redirect("/");
}
