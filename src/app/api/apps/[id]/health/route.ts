import { eq } from "drizzle-orm";
import { getAuthOrigin } from "@/lib/auth-origin";
import { requireUser } from "@/lib/auth";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { toApp } from "@/db/apps";
import { checkAndRecordHealth, getLatestHealthResult } from "@/db/health-history";
import { healthChecksSchema } from "@/lib/health-check";

async function getAppRow(id: string) {
  const [row] = await (await db()).select().from(apps).where(eq(apps.id, id));
  return row;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireUser())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await context.params;
  const row = await getAppRow(id);
  if (!row) return Response.json({ error: "App not found" }, { status: 404 });
  if (!toApp(row).healthChecks) return Response.json({ error: "Health check disabled" }, { status: 409 });
  return Response.json(await getLatestHealthResult(row), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireUser())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const origin = getAuthOrigin(request.headers, request.url).origin;
  if (request.headers.get("origin") !== origin) {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  const row = await getAppRow(id);
  if (!row) return Response.json({ error: "App not found" }, { status: 404 });
  const configs = toApp(row).healthChecks;
  if (!configs) return Response.json({ error: "Health check disabled" }, { status: 409 });
  const parsed = healthChecksSchema.safeParse(configs);
  const result = await checkAndRecordHealth(row, parsed.success ? parsed.data : configs);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
