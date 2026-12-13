import { parseHttpUrl } from "@/lib/app-icons";
import { requireUser } from "@/lib/auth";
import { getAuthOrigin } from "@/lib/auth-origin";
import { discoverFaviconUrls } from "@/lib/discover-favicon";

export async function POST(request: Request) {
  if (!(await requireUser())) return new Response(null, { status: 401 });
  if (request.headers.get("origin") !== getAuthOrigin(request.headers, request.url).origin) {
    return new Response(null, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const target = typeof body === "string" && body.length <= 4096 ? parseHttpUrl(body) : null;
  if (!target) return new Response(null, { status: 400 });
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(3500)]);
  return Response.json(await discoverFaviconUrls(target, signal));
}
