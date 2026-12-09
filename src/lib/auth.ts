import { headers } from "next/headers";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import bcrypt from "bcryptjs";
import { db, getDb } from "@/db/client";
import { accounts, passkeys, sessions, users, verifications } from "@/db/schema";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

// Construct lazily: builds don't need a database or the production secret.
function createAuth() {
  if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_URL) {
    throw new Error("BETTER_AUTH_URL is required in production");
  }
  let origin: URL;
  try {
    origin = new URL(baseURL);
  } catch {
    throw new Error("BETTER_AUTH_URL must be an absolute URL");
  }
  return betterAuth({
    appName: "Dashtop",
    baseURL,
    advanced: { disableOriginCheck: false },
    database: drizzleAdapter(getDb(), {
      provider: "sqlite",
      schema: { user: users, session: sessions, account: accounts, verification: verifications, passkey: passkeys },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Preserve existing bcrypt credentials during the migration.
      password: {
        hash: (password) => bcrypt.hash(password, 12),
        verify: ({ password, hash }) => bcrypt.compare(password, hash),
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    plugins: [
      username({
        minUsernameLength: 1,
        maxUsernameLength: 64,
        usernameNormalization: false,
        usernameValidator: (value) => value.trim().length > 0,
      }),
      passkey({
        rpName: "Dashtop",
        rpID: origin.hostname,
        origin: origin.origin,
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
      }),
      nextCookies(),
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
export async function getAuth() {
  await db();
  instance ??= createAuth();
  return instance;
}

export async function getUserCount(): Promise<number> {
  return (await db()).$count(users);
}

export async function getSessionUser() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export const requireUser = getSessionUser;

export async function destroySession(): Promise<void> {
  const auth = await getAuth();
  await auth.api.signOut({ headers: await headers() });
}
