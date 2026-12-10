import { headers } from "next/headers";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import bcrypt from "bcryptjs";
import { db, getDb } from "@/db/client";
import { accounts, passkeys, sessions, users, verifications } from "@/db/schema";
import { getAuthOrigin } from "./auth-origin";

// Construct lazily so builds don't need a database or the production secret.
function createAuth(origin: URL) {
  return betterAuth({
    appName: "Dashtop",
    baseURL: origin.origin,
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

export async function getAuth(requestHeaders?: Headers, requestUrl?: string) {
  const origin = getAuthOrigin(requestHeaders ?? await headers(), requestUrl);
  await db();
  return createAuth(origin);
}

export async function getUserCount(): Promise<number> {
  return (await db()).$count(users);
}

export async function getSessionUser() {
  const requestHeaders = await headers();
  const auth = await getAuth(requestHeaders);
  const session = await auth.api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

export const requireUser = getSessionUser;

export async function destroySession(): Promise<void> {
  const requestHeaders = await headers();
  const auth = await getAuth(requestHeaders);
  await auth.api.signOut({ headers: requestHeaders });
}
