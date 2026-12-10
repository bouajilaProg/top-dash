"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/db/client";
import { accounts, users } from "@/db/schema";
import { getAuth, getUserCount } from "@/lib/auth";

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
  const requestHeaders = await headers();
  const auth = await getAuth(requestHeaders);

  const database = await db();
  const id = crypto.randomUUID();
  const now = new Date();
  const passwordHash = await bcrypt.hash(password, 12);
  const created = await database.transaction(async (tx) => {
    // Check again within the write transaction to keep setup single-account.
    if ((await tx.$count(users)) > 0) return false;
    await tx.insert(users).values({
      id, name, username: name, displayUsername: name,
      email: `${id}@topdash.invalid`, createdAt: now, updatedAt: now,
    });
    await tx.insert(accounts).values({
      id: crypto.randomUUID(), accountId: id, providerId: "credential",
      userId: id, password: passwordHash, createdAt: now, updatedAt: now,
    });
    return true;
  });
  if (!created) return { error: "Setup has already been completed" };

  await auth.api.signInUsername({
    body: { username: name, password },
    headers: requestHeaders,
  });
  redirect("/");
}
