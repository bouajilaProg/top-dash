"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Plus, Shrink, Settings } from "lucide-react";

import AppGrid from "./AppGrid";
import Nav from "./Nav";

import NiceModal from "@ebay/nice-modal-react";
import AppContextMenu, { type ContextMenuItem, type MenuPosition } from "./AppContextMenu";

import type { App } from "@/static/MockData";
import { useMediaQuery } from "@/hooks/media-query";
import initNiceModal, { openModal } from "./modals/modals";
import { getApps, compactApps, reorderApps } from "@actions/appModule";

import {
  MOBILE_COLS,
  DESKTOP_COLS,
  GRID_DESKTOP_MIN_ROWS,
  GRID_LONG_PRESS_MS,
  GRID_MIN_ROWS
} from "@/static/COSTANTS";
import { useMobileLongPress } from "@/hooks/useMobileLongPress";

initNiceModal();

export default function Dashboard() {
  const [queryClient] = useState(() => new QueryClient());
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [gridMenu, setGridMenu] = useState<MenuPosition | null>(null);

  useEffect(() => {
    let cancelled = false;
    getApps()
      .then((data) => {
        if (!cancelled) setApps(data);
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // Using the new unified openModal function
  const handleAdd = useCallback(() => {
    openModal("add-app-modal", { onAdded: handleRefresh });
  }, [handleRefresh]);

  const handleCompact = useCallback(async () => {
    await compactApps();
    handleRefresh();
  }, [handleRefresh]);

  const handleSettings = useCallback(() => {
    openModal("settings-modal");
  }, []);

  const handleReorder = useCallback(async (reorderedApps: App[]) => {
    setApps(reorderedApps);           // optimistic update — no flicker
    await reorderApps(reorderedApps); // persist in background
  }, []);

  const gridMenuItems: ContextMenuItem[] = useMemo(
    () => [
      { label: "Add app", icon: Plus, onSelect: handleAdd }, // Fixed empty reference here
      { label: "Fill voids", icon: Shrink, onSelect: handleCompact },
      { label: "Settings", icon: Settings, onSelect: handleSettings },
    ],
    [handleAdd, handleCompact, handleSettings]
  );

  const handleGridContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setGridMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const {
    onTouchStart: handleGridTouchStart,
    onTouchMove: handleGridTouchMove,
    onTouchEnd: cancelLongPress,
    onTouchCancel: cancelLongPressOnCancel,
  } = useMobileLongPress({
    onLongPress: (pos) => setGridMenu(pos),
    delayMs: GRID_LONG_PRESS_MS,
  });

  return (
    <QueryClientProvider client={queryClient}>
      <NiceModal.Provider>
        <div className="relative flex h-svh flex-col overflow-hidden bg-neutral">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-base-100/30 to-base-300/10" />
          <Nav appCount={apps.length} onAdd={handleAdd} onSettings={handleSettings} />
          <main className="flex flex-1 flex-col gap-6 overflow-hidden p-6 md:px-16 lg:px-24">
            <div
              className="flex flex-1 select-none flex-col overflow-hidden px-2 py-3"
              onContextMenu={handleGridContextMenu}
              onTouchStart={handleGridTouchStart}
              onTouchMove={handleGridTouchMove}
              onTouchEnd={cancelLongPress}
              onTouchCancel={cancelLongPressOnCancel}
            >
              {loading ? (
                <div className="flex flex-1 items-center justify-center">
                  <div className="loading loading-spinner loading-md text-primary" />
                </div>
              ) : isDesktop ? (
                <AppGrid
                  apps={apps}
                  cols={DESKTOP_COLS}
                  minRows={GRID_DESKTOP_MIN_ROWS}
                  className="mx-auto grid w-full max-w-6xl content-center gap-4 md:gap-x-8 md:gap-y-6 lg:gap-x-12 lg:gap-y-8"
                  onDeleted={handleRefresh}
                  onEdited={handleRefresh}
                  onReorder={handleReorder}
                />
              ) : (
                <AppGrid
                  apps={apps}
                  cols={MOBILE_COLS}
                  minRows={GRID_MIN_ROWS}
                  className="mx-auto grid w-full max-w-md content-center gap-2"
                  onDeleted={handleRefresh}
                  onEdited={handleRefresh}
                  onReorder={handleReorder}
                />
              )}
            </div>
          </main>
          {gridMenu && (
            <AppContextMenu
              position={gridMenu}
              items={gridMenuItems}
              onClose={() => setGridMenu(null)}
            />
          )}
        </div>
      </NiceModal.Provider>
    </QueryClientProvider>
  );
}
