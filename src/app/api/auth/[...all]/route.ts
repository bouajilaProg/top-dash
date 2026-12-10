import { getAuth } from "@/lib/auth";
import { getAuthOrigin } from "@/lib/auth-origin";

async function handle(request: Request) {
  const origin = request.headers.get("origin");
  if (request.method === "POST" && origin !== null && origin !== getAuthOrigin(request.headers, request.url).origin) {
    return Response.json({ code: "INVALID_ORIGIN", message: "Invalid origin" }, { status: 403 });
  }
  return (await getAuth(request.headers, request.url)).handler(request);
}

export const GET = handle;
export const POST = handle;
