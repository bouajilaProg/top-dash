"use client";

import { useCallback, useState } from "react";
import { icons, LucideProps, Pencil, Trash2, CirclePlus } from "lucide-react";
import type { App } from "@/static/MockData";
import { deleteApp } from "../action";
import AppContextMenu, { type MenuPosition } from "./AppContextMenu";
import { useMobileLongPress } from "@/hooks/useMobileLongPress";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { LONG_PRESS_MS } from "@/static/COSTANTS";
import { openModal } from "./modals/modals";

function AppIconView({ icon }: { icon: App["icon"] }) {
  const iconClasses = "h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12";

  if (icon.type === "image") {
    return (
      <img
        src={icon.url}
        alt="app image"
        className={`${iconClasses} object-contain`}
        draggable={false}
      />
    );
  }

  if (icon.type === "icon") {
    const LucideIcon = (icons as Record<string, (props: LucideProps) => React.ReactElement>)[icon.name] ?? CirclePlus;
    return <LucideIcon className={iconClasses} strokeWidth={1.5} />;
  }

  return <CirclePlus className={iconClasses} strokeWidth={1.5} />;
}

interface AppItemProps {
  app: App;
  onDeleted: () => void;
  onEdited: () => void;
  sortableIndex: { id: string | null; index: number | null };
}

export default function AppItem({ app, onDeleted, onEdited, sortableIndex }: AppItemProps) {
  const [menu, setMenu] = useState<MenuPosition | null>(null);

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableIndex.id ?? app.id });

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

  const handleClick = useCallback(() => {
    if (consumeLongPress()) return;
    window.open(app.url, "_blank", "noopener,noreferrer");
  }, [app.url, consumeLongPress]);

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

  const handleDelete = useCallback(async () => {
    const formData = new FormData();
    formData.append("id", app.id);
    const result = await deleteApp(formData);
    if (result.success) onDeleted();
  }, [app.id, onDeleted]);

  return (
    <>
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
        }}
        className={`group relative flex select-none flex-col items-center justify-start gap-2 md:gap-2.5 ${isDragging ? "opacity-50 z-10" : "opacity-100"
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
          className="flex flex-col items-center justify-start gap-2 md:gap-2.5 focus-visible:outline-none"
        >
          <div
            style={app.bgColor ? { backgroundColor: app.bgColor } : undefined}
            className="flex h-14 w-14 md:h-20 md:w-20 lg:h-24 lg:w-24 items-center justify-center rounded-xl md:rounded-2xl lg:rounded-3xl shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary"
            data-bg={app.bgColor ? "custom" : "default"}
          >
            <AppIconView icon={app.icon} />
          </div>
          <span className="w-16 md:w-[5.5rem] lg:w-[7rem] text-center text-[9px] md:text-[11px] lg:text-sm font-medium leading-tight text-base-content/80 line-clamp-2">
            {app.name}
          </span>
        </button>
      </div>
      {menu && (
        <AppContextMenu
          position={menu}
          items={[
            { label: "Edit", icon: Pencil, onSelect: handleEdit },
            { label: "Delete", icon: Trash2, onSelect: handleDelete, danger: true },
          ]}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
