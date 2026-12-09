"use client";

import { useCallback, useState } from "react";

import Icon from "@cloudscape-design/components/icon";
import type { HealthStatus } from "@/lib/health-check";
import type { App } from "@/static/MockData";
import AppContextMenu, { type MenuPosition } from "./AppContextMenu";
import { useMobileLongPress } from "@/hooks/useMobileLongPress";
import { useDraggable } from "@dnd-kit/core";

import { LONG_PRESS_MS } from "@/static/COSTANTS";
import AppIconView from "./AppIconView";
import { openModal } from "./modals/modals";

interface AppItemProps {
  app: App;
  healthStatus?: HealthStatus;
  onDeleted: () => void;
  onEdited: () => void;
}

export default function AppItem({ app, healthStatus, onDeleted, onEdited }: AppItemProps) {
  const [menu, setMenu] = useState<MenuPosition | null>(null);

  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
  } = useDraggable({ id: app.id, data: app });

  const {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
    onTouchCancel: handleTouchCancel,
    consumeLongPress,
  } = useMobileLongPress({
    onLongPress: (pos) => setMenu(pos),
    delayMs: LONG_PRESS_MS,
  });

  const launchBlocked = !!app.healthCheck && healthStatus !== "healthy";

  const handleClick = useCallback(() => {
    if (consumeLongPress() || launchBlocked || isDragging) return;
    window.open(app.url, "_blank", "noopener,noreferrer");
  }, [app.url, consumeLongPress, launchBlocked, isDragging]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handleTouchStartAndStopPropagation = useCallback(
    (e: React.TouchEvent) => {
      e.stopPropagation();
      handleTouchStart(e);
    },
    [handleTouchStart]
  );

  const handleEdit = useCallback(() => {
    openModal("edit-app-modal", { app, onEdited });
  }, [app, onEdited]);

  const handleDelete = useCallback(() => {
    openModal("delete-app-modal", { app, onDeleted });
  }, [app, onDeleted]);

  return (
    <>
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        className={`group relative flex select-none flex-col items-center justify-start gap-2 md:gap-2.5 ${isDragging ? "opacity-50" : "opacity-100"
          }`}
        onContextMenu={handleContextMenu}
        onTouchStart={handleTouchStartAndStopPropagation}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        <button
          type="button"
          onClick={handleClick}
          disabled={launchBlocked}
          aria-disabled={launchBlocked}
          aria-label={`${app.name}${launchBlocked ? healthStatus === "unhealthy" ? " — unavailable" : " — checking availability" : ""}`}
          title={launchBlocked ? "Launch unavailable. You can still drag, right-click, or long-press to edit." : app.name}
          className={`flex flex-col items-center justify-start gap-2 md:gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${launchBlocked ? "cursor-not-allowed" : ""}`}
        >
          <div
            style={app.bgColor ? { backgroundColor: app.bgColor } : undefined}
            className={`flex h-14 w-14 md:h-20 md:w-20 lg:h-24 lg:w-24 items-center justify-center rounded-xl md:rounded-2xl lg:rounded-3xl shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary bg-base-100 ${launchBlocked ? "grayscale opacity-50" : ""}`}
            data-bg={app.bgColor ? "custom" : "default"}
          >
            <AppIconView icon={app.icon} appUrl={app.url} />
          </div>
          <span className="w-16 md:w-[5.5rem] lg:w-[7rem] text-center text-[9px] md:text-[11px] lg:text-sm font-medium leading-tight text-base-content/80 line-clamp-2">
            {app.name}
          </span>
          {app.healthCheck && <span className="text-[11px] font-medium text-base-content/85 md:text-xs">
            {healthStatus === "healthy" ? "Online" : healthStatus === "unhealthy" ? "Unavailable" : "Checking…"}
          </span>}
        </button>
      </div>
      {menu && (
        <AppContextMenu
          position={menu}
          items={[
            { label: "Availability", icon: <Icon name="bar-chart" />, onSelect: () => { openModal("availability-modal", { app }); } },
            { label: "Edit", icon: <Icon name="edit" />, onSelect: handleEdit },
            { label: "Delete", icon: <Icon name="remove" />, onSelect: handleDelete, danger: true },
          ]}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
