"use client";

import { useCallback, useState } from "react";
import NiceModal from "@ebay/nice-modal-react";
import { icons, LucideProps, Pencil, Trash2, CirclePlus } from "lucide-react";
import type { App } from "@/static/MockData";
import { deleteApp } from "../actions";
import AppContextMenu, { type MenuPosition } from "./AppContextMenu";
import { useMobileLongPress } from "../hooks/useMobileLongPress";

/**
 * @function AppIconView
 * @description Renders an app's configured icon: an uploaded image, a named Lucide
 * icon, or — if the icon type is unrecognized or the named Lucide icon doesn't
 * exist — a generic fallback icon.
 */
function AppIconView({ icon }: { icon: App["icon"] }) {
  const iconClasses = "h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12";
  if (icon.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={icon.url}
        alt=""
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
}

const LONG_PRESS_MS = 450;

/**
 * @function AppItem
 * @description Renders a single launchable app tile. Tapping/clicking opens the
 * app's URL; right-click (desktop) or long-press (mobile, via `useMobileLongPress`)
 * opens a context menu with edit/delete actions.
 */
export default function AppItem({ app, onDeleted, onEdited }: AppItemProps) {
  const [menu, setMenu] = useState<MenuPosition | null>(null);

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

  /**
   * @function handleClick
   * @description Opens the app's URL in a new tab, unless this click is actually
   * the tail end of a long press that already opened the context menu.
   */
  const handleClick = useCallback(() => {
    if (consumeLongPress()) return;
    window.open(app.url, "_blank", "noopener,noreferrer");
  }, [app.url, consumeLongPress]);

  /**
   * @function handleContextMenu
   * @description Opens the item's context menu at the cursor position on desktop right-click.
   */
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY });
  }, []);

  /**
   * @function handleTouchStartAndStopPropagation
   * @description Wraps the shared hook's `onTouchStart` so the touch doesn't also
   * trigger a long-press on an ancestor (e.g. the grid background).
   */
  const handleTouchStartAndStopPropagation = useCallback(
    (e: React.TouchEvent) => {
      e.stopPropagation();
      handleTouchStart(e);
    },
    [handleTouchStart]
  );

  /**
   * @function handleEdit
   * @description Opens the "edit app" modal, refreshing the grid once the app is edited.
   */
  const handleEdit = useCallback(() => {
    NiceModal.show("edit-app-modal", { app, onEdited });
  }, [app, onEdited]);

  /**
   * @function handleDelete
   * @description Deletes the app on the server, then refreshes the grid on success.
   */
  const handleDelete = useCallback(async () => {
    const formData = new FormData();
    formData.append("id", app.id);
    const result = await deleteApp(formData);
    if (result.success) onDeleted();
  }, [app.id, onDeleted]);

  return (
    <>
      <div
        className="group relative flex select-none flex-col items-center justify-start gap-2 md:gap-2.5"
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
            className="flex h-14 w-14 md:h-20 md:w-20 lg:h-24 lg:w-24 items-center justify-center rounded-xl md:rounded-2xl lg:rounded-3xl shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary"
            style={{ backgroundColor: app.bgColor || undefined }}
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
