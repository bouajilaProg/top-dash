const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function getAuthOrigin(requestHeaders: Headers, requestUrl?: string): URL {
  const configured = process.env.BETTER_AUTH_URL;
  if (configured) {
    const url = URL.parse(configured);
    if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("BETTER_AUTH_URL must be an absolute HTTP or HTTPS URL");
    }
    return new URL(url.origin);
  }

  // Use the HTTP authority. A proxy must preserve Host when routing to Dashtop.
  // The Origin and X-Forwarded-Host headers cannot choose a trusted hostname.
  const host = requestHeaders.get("host") ?? (requestUrl ? new URL(requestUrl).host : null);
  if (!host && process.env.NODE_ENV !== "production") return new URL("http://localhost:3000");
  if (!host || /[^a-z0-9.:[\]-]/i.test(host)) throw new Error("Invalid or missing request Host");

  const url = URL.parse(`http://${host}`);
  if (!url) throw new Error("Invalid request Host");

  // Remote deployments use HTTPS, even when the reverse proxy connects over HTTP.
  // Build the final URL from the raw authority so explicit ports are preserved.
  return new URL(`${localHosts.has(url.hostname) ? "http" : "https"}://${host}`);
}
