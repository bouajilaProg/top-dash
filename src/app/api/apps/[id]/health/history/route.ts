import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { apps } from "@/db/schema";
import { getAvailabilityHistory } from "@/db/health-history";
import { requireUser } from "@/lib/auth";
import { AVAILABILITY_RANGES, type AvailabilityHours } from "@/lib/availability";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireUser())) return Response.json({ error: "Not authenticated" }, { status: 401 });
  const hours = Number(new URL(request.url).searchParams.get("hours") ?? 24);
  if (!AVAILABILITY_RANGES.includes(hours as AvailabilityHours)) {
    return Response.json({ error: "Range must be 1, 24, or 168 hours" }, { status: 400 });
  }
  const { id } = await context.params;
  const [app] = await (await db()).select({ id: apps.id }).from(apps).where(eq(apps.id, id));
  if (!app) return Response.json({ error: "App not found" }, { status: 404 });
  return Response.json(await getAvailabilityHistory(id, hours as AvailabilityHours), { headers: { "Cache-Control": "no-store" } });
}
