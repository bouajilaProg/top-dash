import { z } from "zod";
import { PRESELECTED_ICONS } from "@/static/COSTANTS";

export function parseHttpUrl(value: string, base?: URL): URL | null {
  try {
    if (!value.trim()) return null;
    const url = new URL(value, base);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export function parseAppIconTarget(appUrl: string): URL | null {
  const value = appUrl.trim();
  if (!value) return null;
  return parseHttpUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
}

/** Use the site's own favicon, including ports on self-hosted apps. */
export function getFaviconUrl(appUrl: string): string | null {
  const url = parseAppIconTarget(appUrl);
  return url ? new URL("/favicon.ico", url).href : null;
}

export const iconSelectionSchema = z.object({
  iconType: z.enum(["favicon", "icon", "image"]),
  iconName: z.string().optional(),
  iconUrl: z.string().trim().max(4096).optional(),
}).refine(
  ({ iconType, iconName }) => iconType !== "icon" || PRESELECTED_ICONS.includes(iconName ?? ""),
  { message: "Invalid icon selection", path: ["iconName"] },
).refine(
  ({ iconType, iconUrl }) => iconType !== "image" || iconUrl === undefined || !!parseHttpUrl(iconUrl),
  { message: "Enter a valid HTTP or HTTPS image URL", path: ["iconUrl"] },
);

export function iconSelectionFromForm(formData: FormData) {
  const iconName = formData.get("iconName")?.toString();
  return {
    // Keep older callers that explicitly select a Lucide icon compatible.
    iconType: formData.get("iconType")?.toString() ?? (iconName ? "icon" : "favicon"),
    iconName,
    iconUrl: formData.get("iconUrl")?.toString(),
  };
}
