"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@cloudscape-design/components/icon";
import { appIconComponents } from "@/lib/icon-components";
import type { AppIcon } from "@/static/MockData";
import { getFaviconUrl, parseAppIconTarget, parseHttpUrl } from "@/lib/app-icons";

function FallbackIcon({ className }: { className: string }) {
  return <Image src="/icons/app-placeholder.webp" width={64} height={64} alt="" className={`${className} object-contain`} draggable={false} />;
}

function RemoteIcon({ src, className, onFailure }: { src: string; className: string; onFailure?: () => void }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const settled = useRef(false);
  const settle = useCallback((loaded: boolean) => {
    if (settled.current) return;
    settled.current = true;
    setStatus(loaded ? "loaded" : "failed");
    if (!loaded) onFailure?.();
  }, [onFailure]);
  const checkCachedImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) settle(image.naturalWidth > 0);
  }, [settle]);

  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      {status !== "loaded" && <FallbackIcon className="h-full w-full" />}
      {status !== "failed" && (
        // Fetch directly in the browser so private apps work without a server proxy.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={checkCachedImage} src={src} alt="" draggable={false} referrerPolicy="no-referrer"
          onLoad={() => settle(true)} onError={() => settle(false)}
          className={`absolute inset-0 h-full w-full rounded-[20%] object-contain ${status === "loaded" ? "" : "opacity-0"}`} />
      )}
    </span>
  );
}

function SiteFavicon({ target, defaultIcon, className }: { target: string; defaultIcon: string; className: string }) {
  const [failedCount, setFailedCount] = useState(0);
  const [discovered, setDiscovered] = useState<string[]>([]);
  const defaultFailed = failedCount > 0;
  const nextIcon = useCallback(() => setFailedCount((count) => count + 1), []);

  useEffect(() => {
    if (!defaultFailed) return;
    const controller = new AbortController();
    // Wait briefly before discovery so typing a URL in the editor doesn't send partial targets.
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/favicon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(target),
          signal: controller.signal,
        });
        if (!response.ok) return;
        const urls: unknown = await response.json();
        if (!controller.signal.aborted && Array.isArray(urls)) {
          setDiscovered(urls.filter((url): url is string => (
            typeof url === "string" && url !== defaultIcon && !!parseHttpUrl(url)
          )));
        }
      } catch {
        // Leave the fallback visible when discovery is unavailable.
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [defaultFailed, defaultIcon, target]);

  const src = defaultFailed ? discovered[failedCount - 1] : defaultIcon;
  if (!src) return <FallbackIcon className={className} />;
  return <RemoteIcon key={src} src={src} className={className} onFailure={nextIcon} />;
}

export default function AppIconView({ icon, appUrl, className = "h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12" }: {
  icon: AppIcon; appUrl: string; className?: string;
}) {
  if (icon.type === "icon") {
    const PackIcon = appIconComponents[icon.name];
    if (PackIcon) return <PackIcon className={className} strokeWidth={1.75} aria-hidden="true" />;
    return <Icon name="globe" size="large" />;
  }
  if (icon.type === "image" && icon.url) {
    return <RemoteIcon key={icon.url} src={icon.url} className={className} />;
  }
  if (icon.type === "favicon") {
    const target = parseAppIconTarget(appUrl);
    const defaultIcon = getFaviconUrl(appUrl);
    if (target && defaultIcon) {
      target.hash = "";
      target.search = "";
      return <SiteFavicon key={target.href} target={target.href} defaultIcon={defaultIcon} className={className} />;
    }
  }
  return <FallbackIcon className={className} />;
}
