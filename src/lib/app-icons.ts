import { z } from "zod";
import { PRESELECTED_ICONS } from "@/static/COSTANTS";

/** Use the site's own favicon, including ports on self-hosted apps. */
export function getFaviconUrl(appUrl: string): string | null {
  try {
    if (!appUrl.trim() || (/^[a-z][a-z0-9+.-]*:\/\//i.test(appUrl) && !/^https?:\/\//i.test(appUrl))) return null;
    const url = new URL(/^https?:\/\//i.test(appUrl) ? appUrl : `https://${appUrl}`);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    return new URL("/favicon.ico", url.origin).href;
  } catch {
    return null;
  }
}

export const iconSelectionSchema = z.object({
  iconType: z.enum(["favicon", "icon", "image"]),
  iconName: z.string().optional(),
}).refine(
  ({ iconType, iconName }) => iconType !== "icon" || PRESELECTED_ICONS.includes(iconName ?? ""),
  { message: "Invalid icon selection", path: ["iconName"] },
);

export function iconSelectionFromForm(formData: FormData) {
  const iconName = formData.get("iconName")?.toString();
  return {
    // Keep older callers that explicitly select a Lucide icon compatible.
    iconType: formData.get("iconType")?.toString() ?? (iconName ? "icon" : "favicon"),
    iconName,
  };
}
