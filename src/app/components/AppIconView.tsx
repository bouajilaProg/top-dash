"use client";

import Image from "next/image";
import { useState } from "react";
import Icon from "@cloudscape-design/components/icon";
import { appIconComponents } from "@/lib/icon-components";
import type { AppIcon } from "@/static/MockData";
import { getFaviconUrl } from "@/lib/app-icons";

function FallbackIcon({ className }: { className: string }) {
  return <Image src="/icons/app-placeholder.webp" width={64} height={64} alt="" className={`${className} object-contain`} draggable={false} />;
}

function RemoteIcon({ src, className }: { src: string; className: string }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      {status !== "loaded" && <FallbackIcon className="h-full w-full" />}
      {status !== "failed" && (
        // Fetch directly in the browser so private apps work without a server proxy.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" draggable={false} referrerPolicy="no-referrer"
          onLoad={() => setStatus("loaded")} onError={() => setStatus("failed")}
          className={`absolute inset-0 h-full w-full rounded-[20%] object-contain ${status === "loaded" ? "" : "opacity-0"}`} />
      )}
    </span>
  );
}

export default function AppIconView({ icon, appUrl, className = "h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12" }: {
  icon: AppIcon; appUrl: string; className?: string;
}) {
  if (icon.type === "icon") {
    const PackIcon = appIconComponents[icon.name];
    if (PackIcon) return <PackIcon className={className} strokeWidth={1.75} aria-hidden="true" />;
    return <Icon name="globe" size="large" />;
  }
  const src = icon.type === "favicon" ? getFaviconUrl(appUrl) : icon.url;
  if (!src) return <FallbackIcon className={className} />;
  // Reset loading/failure when the app URL or selected image changes.
  return <RemoteIcon key={src} src={src} className={className} />;
}
