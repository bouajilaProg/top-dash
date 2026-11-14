"use client";

import { useState } from "react";
import { icons, Globe, type LucideProps } from "lucide-react";
import type { AppIcon } from "@/static/MockData";
import { getFaviconUrl } from "@/lib/app-icons";

function RemoteIcon({ src, className }: { src: string; className: string }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      {status !== "loaded" && <Globe className="h-full w-full" strokeWidth={1.5} aria-hidden="true" />}
      {status !== "failed" && (
        // Fetch directly in the browser so private apps work without a server proxy.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" draggable={false} referrerPolicy="no-referrer"
          onLoad={() => setStatus("loaded")} onError={() => setStatus("failed")}
          className={`absolute inset-0 h-full w-full object-contain ${status === "loaded" ? "" : "opacity-0"}`} />
      )}
    </span>
  );
}

export default function AppIconView({ icon, appUrl, className = "h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12" }: {
  icon: AppIcon; appUrl: string; className?: string;
}) {
  if (icon.type === "icon") {
    const Icon = (icons as Record<string, React.ComponentType<LucideProps>>)[icon.name] ?? Globe;
    return <Icon className={className} strokeWidth={1.5} aria-hidden="true" />;
  }
  const src = icon.type === "favicon" ? getFaviconUrl(appUrl) : icon.url;
  if (!src) return <Globe className={className} strokeWidth={1.5} aria-hidden="true" />;
  // Reset loading/failure when the app URL or selected image changes.
  return <RemoteIcon key={src} src={src} className={className} />;
}
