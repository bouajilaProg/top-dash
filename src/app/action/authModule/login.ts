"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { createSession, getUserCount, verifyPassword } from "@/lib/auth";
import type { AuthState } from "./setup";

export async function loginUser(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if ((await getUserCount()) === 0) {
    redirect("/setup");
  }

  const name = formData.get("name")?.toString().trim() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!name || !password) {
    return { error: "Username and password are required" };
  }

  const database = await db();
  const [user] = await database
    .select()
    .from(users)
    .where(eq(users.name, name));

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid credentials" };
  }

  await createSession(user.id);
  redirect("/");
}
