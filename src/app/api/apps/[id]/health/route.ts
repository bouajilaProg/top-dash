import { eq } from "drizzle-orm";
import { getAuthOrigin } from "@/lib/auth-origin";
import { requireUser } from "@/lib/auth";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { toApp } from "@/db/apps";
import { recordHealthResult } from "@/db/health-history";
import { checkAppHealth } from "@/lib/check-app-health";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireUser())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const origin = getAuthOrigin(request.headers, request.url).origin;
  if (request.headers.get("origin") !== origin) {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  const [row] = await (await db()).select().from(apps).where(eq(apps.id, id));
  if (!row) return Response.json({ error: "App not found" }, { status: 404 });
  const app = toApp(row);
  const configs = app.healthChecks ?? (app.healthCheck ? [app.healthCheck] : undefined);
  if (!configs || configs.length === 0) return Response.json({ error: "Health check disabled" }, { status: 409 });
  const result = await checkAppHealth(id, configs);
  await recordHealthResult(id, result);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
