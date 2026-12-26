import { describe, it, expect, vi, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { getApps, addApp, updateApp, deleteApp, reorderApps, compactApps } from "@actions/appModule";
import { getSetting, setSetting } from "@actions/settingsModule";
import { setupUser, logout } from "@actions/authModule";
import { db } from "@/db/client";
import { accounts, apps, healthSamples, passkeys, sessions, users, verifications } from "@/db/schema";
import { GET as getHistory } from "@/app/api/apps/[id]/health/history/route";
import { recordHealthResult, getAvailabilityHistory } from "@/db/health-history";
import { GET as getHealth, POST as checkHealth } from "@/app/api/apps/[id]/health/route";
import { getAuth } from "@/lib/auth";
import { GET as authGet, POST as authPost } from "@/app/api/auth/[...all]/route";
import bcrypt from "bcryptjs";

const { cookieStore, requestHeaders } = vi.hoisted(() => {
  const cookieStore = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
  return { cookieStore, requestHeaders: new Headers() };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue(cookieStore),
  headers: vi.fn().mockImplementation(async () => requestHeaders),
}));

vi.mock("next/headers.js", () => ({
  cookies: vi.fn().mockResolvedValue(cookieStore),
  headers: vi.fn().mockImplementation(async () => requestHeaders),
}));

async function clearDatabase() {
  const database = await db();
  await database.delete(healthSamples);
  await database.delete(apps);
  await database.delete(sessions);
  await database.delete(accounts);
  await database.delete(passkeys);
  await database.delete(verifications);
  await database.delete(users);
}

async function seedAuthenticated() {
  const database = await db();
  await database.insert(users).values({
    id: "user1",
    name: "admin",
    email: "admin@topdash.invalid",
    username: "admin",
    updatedAt: new Date(),
    createdAt: new Date(),
  });
  await database.insert(accounts).values({
    id: "account1", accountId: "user1", providerId: "credential", userId: "user1",
    password: await bcrypt.hash("password123", 4), createdAt: new Date(), updatedAt: new Date(),
  });
  const auth = await getAuth();
  const result = await auth.api.signInUsername({
    body: { username: "admin", password: "password123" }, returnHeaders: true,
  });
  requestHeaders.set("cookie", result.headers.get("set-cookie")!.split(";")[0]);
}

const seedApps = [
  {
    id: "portfolio",
    name: "Portfolio",
    icon: { type: "icon" as const, name: "Briefcase" },
    url: "https://bouajila.com",
    position: 0,
    bgColor: "#0ea5e9",
  },
  {
    id: "admin",
    name: "Admin",
    icon: { type: "icon" as const, name: "Shield" },
    url: "https://dokploy.bouajila.top",
    position: 5,
    bgColor: "#ef4444",
  },
];

async function seedAppRows() {
  const database = await db();
  await database.insert(apps).values(
    seedApps.map((a) => ({
      id: a.id,
      name: a.name,
      iconType: a.icon.type,
      iconName: a.icon.name,
      iconUrl: null,
      url: a.url,
      position: a.position,
      bgColor: a.bgColor,
      createdAt: new Date(),
    }))
  );
}

beforeEach(async () => {
  requestHeaders.delete("cookie");
  cookieStore.get.mockReset();
  cookieStore.set.mockClear();
  cookieStore.delete.mockClear();
  await clearDatabase();
});

describe("app actions (authenticated)", () => {
  beforeEach(async () => {
    await seedAuthenticated();
    await seedAppRows();
  });

  it("getApps returns rows mapped back to the App shape", async () => {
    const result = await getApps();
    expect(result).toEqual(seedApps);
  });

  it("addApp adds a valid app and assigns next position", async () => {
    const formData = new FormData();
    formData.append("name", "New App");
    formData.append("url", "https://example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#0ea5e9");

    const result = await addApp(formData);

    expect(result.success).toBe(true);
    expect(result.app!.name).toBe("New App");
    expect(result.app!.position).toBe(6); // max position of seed is 5
    expect(result.app!.icon).toEqual({ type: "icon", name: "Globe" });
  });

  it("defaults to a favicon when no icon is selected and persists it", async () => {
    const form = new FormData();
    form.set("name", "Auto icon");
    form.set("url", "https://example.com/nested/app");
    form.set("bgColor", "#0ea5e9");
    const result = await addApp(form);
    expect(result.success).toBe(true);
    expect(result.app?.icon).toEqual({ type: "favicon", url: "https://example.com/favicon.ico" });
    expect((await getApps()).find((app) => app.id === result.app?.id)?.icon).toEqual(result.app?.icon);
  });

  it("switches between favicon and icon pack while updating the color and URL", async () => {
    const form = new FormData();
    form.set("id", "portfolio");
    form.set("name", "Portfolio");
    form.set("url", "http://192.168.1.20:8080/tools");
    form.set("bgColor", "#ef4444");
    form.set("iconType", "favicon");
    let result = await updateApp(form);
    expect(result.app?.icon).toEqual({ type: "favicon", url: "http://192.168.1.20:8080/favicon.ico" });
    expect(result.app?.bgColor).toBe("#ef4444");
    form.set("url", "https://example.com/new");
    result = await updateApp(form);
    expect(result.app?.icon).toEqual({ type: "favicon", url: "https://example.com/favicon.ico" });
    form.set("iconType", "icon");
    form.set("iconName", "Github");
    result = await updateApp(form);
    expect(result.app?.icon).toEqual({ type: "icon", name: "Github" });
  });

  it("saves a custom image and keeps it when editing other fields", async () => {
    const form = new FormData();
    form.set("name", "Private app");
    form.set("url", "http://192.168.1.20:8080/tools");
    form.set("bgColor", "#ef4444");
    form.set("iconType", "image");
    form.set("iconUrl", "http://192.168.1.20:8080/assets/logo.svg");
    const created = await addApp(form);
    expect(created.app?.icon).toEqual({ type: "image", url: form.get("iconUrl") });
    form.set("id", created.app!.id);
    form.set("name", "Renamed app");
    form.delete("iconUrl");
    expect((await updateApp(form)).app?.icon).toEqual(created.app?.icon);
    expect((await getApps()).find((app) => app.id === created.app?.id)?.icon).toEqual(created.app?.icon);
  });

  it("persists and disables individual health check settings", async () => {
    const form = new FormData();
    form.set("id", "portfolio"); form.set("name", "Portfolio");
    form.set("url", "https://example.com"); form.set("bgColor", "#0ea5e9");
    form.set("healthCheckEnabled", "true");
    form.set("healthCheckUrl", "http://192.168.1.20:8080/health");
    form.set("healthCheckMethod", "POST"); form.set("healthCheckInterval", "30");
    const updated = await updateApp(form);
    expect(updated.app?.healthCheck).toEqual({ url: "http://192.168.1.20:8080/health", method: "POST", intervalSeconds: 30 });
    expect((await getApps()).find((app) => app.id === "portfolio")?.healthCheck).toEqual(updated.app?.healthCheck);
    form.set("healthCheckInterval", "0");
    expect((await updateApp(form)).success).toBe(false);
    form.set("healthCheckInterval", "30"); form.set("healthCheckMethod", "DELETE");
    expect((await updateApp(form)).success).toBe(false);
    form.set("healthCheckEnabled", "false");
    expect((await updateApp(form)).app?.healthCheck).toBeUndefined();
  });

  it("keeps each app's health settings independent", async () => {
    function settings(id: string, url: string, method: string, interval: string) {
      const form = new FormData();
      form.set("id", id); form.set("name", id); form.set("url", "https://example.com");
      form.set("bgColor", "#0ea5e9"); form.set("healthCheckEnabled", "true");
      form.set("healthCheckUrl", url); form.set("healthCheckMethod", method); form.set("healthCheckInterval", interval);
      return form;
    }
    const first = settings("portfolio", "https://first.example.com/health", "GET", "10");
    const second = settings("admin", "https://second.example.com/status", "POST", "90");
    expect((await updateApp(first)).success).toBe(true);
    expect((await updateApp(second)).success).toBe(true);
    first.set("healthCheckEnabled", "false");
    await updateApp(first);
    const saved = await getApps();
    expect(saved.find((app) => app.id === "portfolio")?.healthCheck).toBeUndefined();
    expect(saved.find((app) => app.id === "admin")?.healthCheck).toEqual({
      url: "https://second.example.com/status", method: "POST", intervalSeconds: 90,
    });
  });

  it("checks only saved settings and requires the dashboard origin", async () => {
    const database = await db();
    await database.update(apps).set({ healthCheckUrl: "https://example.com/health", healthCheckMethod: "POST", healthCheckInterval: 15 });
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const context = { params: Promise.resolve({ id: "portfolio" }) };
    try {
      const bad = await checkHealth(new Request("http://localhost:3000/api/apps/portfolio/health", { method: "POST", headers: { origin: "https://evil.example" } }), context);
      expect(bad.status).toBe(403);
      expect(fetchMock).not.toHaveBeenCalled();
      const response = await checkHealth(new Request("http://localhost:3000/api/apps/portfolio/health", {
        method: "POST", headers: { origin: "http://localhost:3000" }, body: JSON.stringify({ url: "https://attacker.example" }),
      }), context);
      expect(await response.json()).toMatchObject({ ok: false, status: 503 });
      expect(fetchMock).toHaveBeenCalledWith("https://example.com/health", expect.objectContaining({ method: "POST" }));
      await checkHealth(new Request("http://localhost:3000/api/apps/portfolio/health", { method: "POST", headers: { origin: "http://localhost:3000" } }), context);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(await database.$count(healthSamples)).toBe(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it("persists unique check results and exposes app-specific history", async () => {
    const now = Date.now();
    const passed = { ok: true, status: 200, checkedAt: now - 1000 };
    await recordHealthResult("portfolio", passed);
    await recordHealthResult("portfolio", passed);
    await recordHealthResult("portfolio", { ok: false, status: 503, checkedAt: now });
    await recordHealthResult("admin", { ok: true, status: 200, checkedAt: now });
    const history = await getAvailabilityHistory("portfolio", 24, now);
    expect(history).toMatchObject({ total: 2, passed: 1, failed: 1, percentage: 50, hasHistory: true });
    const response = await getHistory(new Request("http://localhost:3000/api/apps/portfolio/health/history?hours=24"), { params: Promise.resolve({ id: "portfolio" }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ total: 2, percentage: 50 });
    expect((await getHistory(new Request("http://localhost:3000/api/apps/portfolio/health/history?hours=999"), { params: Promise.resolve({ id: "portfolio" }) })).status).toBe(400);

    expect(await getAvailabilityHistory("portfolio", 1, now + 2 * 3600000))
      .toMatchObject({ total: 0, percentage: null, hasHistory: true });
    expect(await getAvailabilityHistory("missing", 1, now))
      .toMatchObject({ total: 0, percentage: null, hasHistory: false });
  });

  it("reads saved health without probing and discards samples from superseded settings", async () => {
    const database = await db();
    const [config] = await database.update(apps).set({ healthCheckUrl: "https://example.com/health" })
      .where(eq(apps.id, "portfolio")).returning();
    const result = { ok: true, status: 200, checkedAt: Date.now() };
    const context = { params: Promise.resolve({ id: config.id }) };
    const request = new Request("http://localhost:3000/api/apps/portfolio/health");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    try {
      expect(await (await getHealth(request, context)).json()).toBeNull();
      await recordHealthResult(config.id, result, config);
      expect(await (await getHealth(request, context)).json()).toEqual(result);
      await database.update(apps).set({ healthCheckUrl: "https://example.com/new" })
        .where(eq(apps.id, config.id));
      await recordHealthResult(config.id, { ...result, checkedAt: result.checkedAt + 1 }, config);
      expect(await (await getHealth(request, context)).json()).toBeNull();
      expect(await database.$count(healthSamples)).toBe(1);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("removes recorded history with a deleted app", async () => {
    await recordHealthResult("portfolio", { ok: true, status: 200, checkedAt: Date.now() });
    const form = new FormData(); form.set("id", "portfolio");
    expect((await deleteApp(form)).success).toBe(true);
    expect(await (await db()).$count(healthSamples)).toBe(0);
  });

  it("prunes samples older than 30 days", async () => {
    await recordHealthResult("portfolio", { ok: false, status: 500, checkedAt: Date.now() - 31 * 86400000 });
    await recordHealthResult("portfolio", { ok: true, status: 200, checkedAt: Date.now() });
    expect(await (await db()).$count(healthSamples)).toBe(1);
  });

  it("addApp rejects empty name", async () => {
    const formData = new FormData();
    formData.append("name", "");
    formData.append("url", "https://example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#0ea5e9");

    const result = await addApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Name is required");
  });

  it("addApp rejects invalid url", async () => {
    const formData = new FormData();
    formData.append("name", "Test");
    formData.append("url", "not-a-url");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#0ea5e9");

    const result = await addApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/valid/i);
  });

  it("addApp rejects invalid icon", async () => {
    const formData = new FormData();
    formData.append("name", "Test");
    formData.append("url", "https://example.com");
    formData.append("iconName", "InvalidIcon");
    formData.append("bgColor", "#0ea5e9");

    const result = await addApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid icon selection");
  });

  it("addApp rejects invalid color", async () => {
    const formData = new FormData();
    formData.append("name", "Test");
    formData.append("url", "https://example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#zzzzzz");

    const result = await addApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid color selection");
  });

  it("updateApp edits an existing app", async () => {
    const formData = new FormData();
    formData.append("id", "portfolio");
    formData.append("name", "Renamed");
    formData.append("url", "https://new.example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#10b981");

    const result = await updateApp(formData);
    expect(result.success).toBe(true);
    expect(result.app!.name).toBe("Renamed");
    expect(result.app!.icon).toEqual({ type: "icon", name: "Globe" });
    expect(result.app!.bgColor).toBe("#10b981");
  });

  it("updateApp returns error when id not found", async () => {
    const formData = new FormData();
    formData.append("id", "nonexistent");
    formData.append("name", "X");
    formData.append("url", "https://example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#0ea5e9");

    const result = await updateApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("App not found");
  });

  it("deleteApp removes an app by id", async () => {
    const formData = new FormData();
    formData.append("id", "admin");

    const result = await deleteApp(formData);
    expect(result.success).toBe(true);

    const remaining = await getApps();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe("portfolio");
  });

  it("deleteApp returns error when id not found", async () => {
    const formData = new FormData();
    formData.append("id", "nonexistent");

    const result = await deleteApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("App not found");
  });

  it("deleteApp rejects missing id", async () => {
    const formData = new FormData();
    const result = await deleteApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("ID is required");
  });

  it("reorderApps persists new positions", async () => {
    const result = await reorderApps([
      { ...seedApps[1], position: 0 },
      { ...seedApps[0], position: 1 },
    ]);
    expect(result.success).toBe(true);

    const rows = await getApps();
    expect(rows[0].id).toBe("admin");
    expect(rows[0].position).toBe(0);
    expect(rows[1].id).toBe("portfolio");
    expect(rows[1].position).toBe(1);
  });

  it("compactApps rewrites contiguous positions", async () => {
    await compactApps();
    const rows = await getApps();
    expect(rows.map((a) => a.position)).toEqual([0, 1]);
  });

  it("setSetting stores and getSetting retrieves values", async () => {
    await setSetting("topdash:showEmptySlots", "true");
    expect(await getSetting("topdash:showEmptySlots")).toBe("true");
  });
});

describe("app actions (unauthenticated)", () => {
  beforeEach(async () => {
    await seedAppRows();
  });

  it("protects health history from unauthenticated access", async () => {
    expect((await getHistory(new Request("http://localhost:3000/api/apps/portfolio/health/history"), { params: Promise.resolve({ id: "portfolio" }) })).status).toBe(401);
  });

  it("rejects unauthenticated health probes", async () => {
    const result = await checkHealth(new Request("http://localhost:3000/api/apps/portfolio/health", { method: "POST" }), { params: Promise.resolve({ id: "portfolio" }) });
    expect(result.status).toBe(401);
  });

  it("protects saved health status from unauthenticated access", async () => {
    const response = await getHealth(new Request("http://localhost:3000/api/apps/portfolio/health"), { params: Promise.resolve({ id: "portfolio" }) });
    expect(response.status).toBe(401);
  });

  it("getApps returns an empty list", async () => {
    expect(await getApps()).toEqual([]);
  });

  it("addApp returns Not authenticated", async () => {
    const formData = new FormData();
    formData.append("name", "Test");
    formData.append("url", "https://example.com");
    formData.append("iconName", "Globe");
    formData.append("bgColor", "#0ea5e9");

    const result = await addApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Not authenticated");
  });

  it("deleteApp returns Not authenticated", async () => {
    const formData = new FormData();
    formData.append("id", "portfolio");
    const result = await deleteApp(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Not authenticated");
  });
});

describe("logout", () => {
  it("deletes the session row and clears the cookie", async () => {
    await seedAuthenticated();
    await expect(logout()).rejects.toThrow("NEXT_REDIRECT");
    const database = await db();
    const remaining = await database.select().from(sessions);
    expect(remaining).toHaveLength(0);
  });

  it("expires the browser cookie through the auth endpoint even with no session", async () => {
    const auth = await getAuth();
    const response = await auth.handler(new Request("http://localhost:3000/api/auth/sign-out", {
      method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: "{}",
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/better-auth.session_token=;.*Max-Age=0/i);
  });
});

describe("setupUser", () => {
  it("rejects mismatched passwords", async () => {
    const formData = new FormData();
    formData.append("name", "admin");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password124");

    const result = await setupUser({}, formData);
    expect(result.error).toBe("Passwords do not match");
  });

  it("rejects short passwords", async () => {
    const formData = new FormData();
    formData.append("name", "admin");
    formData.append("password", "short");
    formData.append("confirmPassword", "short");

    const result = await setupUser({}, formData);
    expect(result.error).toBe("Password must be at least 8 characters");
  });

  it("creates the admin once and accepts the same credentials from a new client", async () => {
    const formData = new FormData();
    formData.append("name", "admin");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password123");

    await expect(setupUser({}, formData)).rejects.toThrow("NEXT_REDIRECT");
    const secondSetup = new FormData();
    secondSetup.set("name", "second-admin");
    secondSetup.set("password", "other-password");
    secondSetup.set("confirmPassword", "other-password");
    expect(await setupUser({}, secondSetup)).toEqual({ error: "Setup has already been completed" });

    const response = await authPost(new Request("http://localhost:3000/api/auth/sign-in/username", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "password123" }),
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("better-auth.session_token=");
    expect(await (await db()).$count(users)).toBe(1);
    expect(await (await db()).$count(accounts)).toBe(1);
  });
});

describe("Better Auth passkey endpoints", () => {
  async function request(path: string, method = "GET", body?: object, authenticated = false) {
    const auth = await getAuth();
    return auth.handler(new Request(`http://localhost:3000/api/auth${path}`, {
      method,
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
        ...(authenticated ? { cookie: requestHeaders.get("cookie") ?? "" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }));
  }

  it("derives passkey hosts per request and rejects a mismatched sign-in origin", async () => {
    vi.stubEnv("BETTER_AUTH_URL", "");
    try {
      for (const host of ["dash.example.test", "other.example.test"]) {
        const response = await authGet(new Request("http://internal:3000/api/auth/passkey/generate-authenticate-options", {
          headers: { host, "x-forwarded-host": "untrusted.example.test" },
        }));
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({ rpId: host });
      }

      await seedAuthenticated();
      const signIn = (origin: string) => authPost(new Request("http://internal:3000/api/auth/sign-in/username", {
        method: "POST",
        headers: { host: "dash.example.test", origin, "content-type": "application/json" },
        body: JSON.stringify({ username: "admin", password: "password123" }),
      }));

      expect((await signIn("https://untrusted.example.test")).status).toBe(403);
      const response = await signIn("https://dash.example.test");
      expect(response.status).toBe(200);
      expect(response.headers.get("set-cookie")).toMatch(/better-auth\.session_token=.*Secure/i);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("requires a session to enroll and manage passkeys", async () => {
    expect((await request("/passkey/generate-register-options")).status).toBe(401);
    expect((await request("/passkey/list-user-passkeys")).status).toBe(401);
    expect((await request("/passkey/delete-passkey", "POST", { id: "someone-elses-key" })).status).toBe(401);
  });

  it("issues discoverable, verified passkey options for the signed-in account", async () => {
    await seedAuthenticated();
    const response = await request("/passkey/generate-register-options", "GET", undefined, true);
    expect(response.status).toBe(200);
    const options = await response.json();
    expect(options.rp).toMatchObject({ id: "localhost", name: "Dashtop" });
    expect(options.authenticatorSelection).toMatchObject({ residentKey: "required", userVerification: "required" });
    expect(options.challenge).toBeTruthy();
    expect(response.headers.get("set-cookie")).toContain("better-auth-passkey");
  });

  it("requires user verification for passkey sign-in", async () => {
    const response = await request("/passkey/generate-authenticate-options");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ rpId: "localhost", userVerification: "required" });
  });

  it("accepts the existing password and rejects incorrect credentials", async () => {
    await seedAuthenticated();
    const valid = await request("/sign-in/username", "POST", { username: "admin", password: "password123" });
    expect(valid.status).toBe(200);
    expect(valid.headers.get("set-cookie")).toContain("better-auth.session_token=");
    expect((await request("/sign-in/username", "POST", { username: "admin", password: "wrong-password" })).ok).toBe(false);
  });

  it("lists and removes an owned passkey", async () => {
    await seedAuthenticated();
    await (await db()).insert(passkeys).values({
      id: "key1", name: "iPhone", publicKey: "test-public-key", userId: "user1",
      credentialID: "credential1", counter: 0, deviceType: "multiDevice", backedUp: true,
    });
    const list = await request("/passkey/list-user-passkeys", "GET", undefined, true);
    expect(await list.json()).toEqual([expect.objectContaining({ id: "key1", name: "iPhone" })]);
    expect((await request("/passkey/delete-passkey", "POST", { id: "key1" }, true)).ok).toBe(true);
    expect(await (await db()).$count(passkeys)).toBe(0);
  });

  it("rejects forged assertions", async () => {
    expect((await request("/passkey/verify-authentication", "POST", { response: {} })).ok).toBe(false);
  });

  it("disables public account creation", async () => {
    const response = await request("/sign-up/email", "POST", {
      name: "intruder", username: "intruder", email: "intruder@example.com", password: "password123",
    });
    expect(response.ok).toBe(false);
    expect(await (await db()).$count(users)).toBe(0);
  });

  it("rejects an untrusted origin", async () => {
    await seedAuthenticated();
    const auth = await getAuth();
    const response = await auth.handler(new Request("http://localhost:3000/api/auth/sign-out", {
      method: "POST", headers: { cookie: requestHeaders.get("cookie")!, origin: "https://evil.example", "content-type": "application/json" }, body: "{}",
    }));
    expect(response.status).toBe(403);
  });
});
