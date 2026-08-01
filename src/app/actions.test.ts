import { describe, it, expect, vi, beforeEach } from "vitest";
import { getApps, addApp, updateApp, deleteApp, reorderApps, compactApps } from "@actions/appModule";
import { getSetting, setSetting } from "@actions/settingsModule";
import { setupUser, logout } from "@actions/authModule";
import { db } from "@/db/client";
import { apps, sessions, users } from "@/db/schema";
import { SESSION_COOKIE } from "@/lib/auth";

const { cookieStore } = vi.hoisted(() => {
  const cookieStore = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
  return { cookieStore };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue(cookieStore),
}));

async function clearDatabase() {
  const database = await db();
  await database.delete(apps);
  await database.delete(sessions);
  await database.delete(users);
}

async function seedAuthenticated() {
  const database = await db();
  await database.insert(users).values({
    id: "user1",
    name: "admin",
    passwordHash: "hash",
    createdAt: new Date(),
  });
  await database.insert(sessions).values({
    id: "token-1",
    userId: "user1",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  cookieStore.get.mockReturnValue({ name: SESSION_COOKIE, value: "token-1" });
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
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
    const database = await db();
    const remaining = await database.select().from(sessions);
    expect(remaining).toHaveLength(0);
  });

  it("clears the cookie even with no session", async () => {
    await expect(logout()).rejects.toThrow("NEXT_REDIRECT");
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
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

  it("rejects when an account already exists", async () => {
    await seedAuthenticated();
    const formData = new FormData();
    formData.append("name", "admin");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password123");

    const result = await setupUser({}, formData);
    expect(result.error).toBe("Setup has already been completed");
  });
});
