"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  type DragStartEvent,
  type DragEndEvent,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";

import { useAppHealth } from "@/hooks/useAppHealth";
import { useSetting } from "@/hooks/useSetting";
import GridItem from "./GridItem";
import AppItem from "./AppItem";
import type { App } from "@/static/MockData";

interface AppGridProps {
  apps: App[];
  cols: number;
  minRows: number;
  className: string;
  onDeleted: () => void;
  onEdited: () => void;
  onReorder: (apps: App[]) => void;
}

export default function AppGrid({
  apps,
  cols,
  minRows,
  className,
  onDeleted,
  onEdited,
  onReorder,
}: AppGridProps) {
  const health = useAppHealth(apps);
  const [showEmptySlots] = useSetting("topdash:showEmptySlots", true);
  const cellCount = cols * minRows;
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    })
  );

  const ordered = useMemo(() => {
    const byPosition = new Map<number, App>();

    for (const app of apps) {
      byPosition.set(app.position, app);
    }

    const list: (App | null)[] = [];

    for (let i = 0; i < cellCount; i++) {
      list.push(byPosition.get(i) ?? null);
    }

    return list;
  }, [apps, cellCount]);

  const activeApp = useMemo(
    () => apps.find((app) => app.id === activeId),
    [apps, activeId]
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const shiftRightIfPossible = (
    targetIndex: number,
    draggedId: string
  ): App[] | null => {
    const otherApps = apps.filter((app) => app.id !== draggedId);

    const positionMap = new Map<number, App>();
    for (const app of otherApps) {
      positionMap.set(app.position, app);
    }

    let emptyIndex = -1;

    for (let i = targetIndex; i < cellCount; i++) {
      if (!positionMap.has(i)) {
        emptyIndex = i;
        break;
      }
    }

    if (emptyIndex === -1) {
      return null;
    }

    const shifted = otherApps.map((app) => {
      if (app.position >= targetIndex && app.position < emptyIndex) {
        return {
          ...app,
          position: app.position + 1,
        };
      }

      return app;
    });

    const dragged = apps.find((app) => app.id === draggedId)!;

    shifted.push({
      ...dragged,
      position: targetIndex,
    });

    return shifted;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);

    const { active, over } = event;
    if (!over) return;

    const overData = over.data.current;
    if (!overData) return;

    const targetIndex = overData.index as number;

    // Empty slot
    if (!overData.isOccupied) {
      onReorder(
        apps.map((app) =>
          app.id === active.id
            ? {
              ...app,
              position: targetIndex,
            }
            : app
        )
      );

      return;
    }

    // Occupied slot
    const shifted = shiftRightIfPossible(
      targetIndex,
      active.id as string
    );

    if (shifted) {
      onReorder(shifted);
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        className={`grid min-h-full flex-1 [--launcher-row-min:7rem] md:[--launcher-row-min:9rem] lg:[--launcher-row-min:10.5rem] ${className}`}
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridAutoRows: "minmax(var(--launcher-row-min), 1fr)",
        }}
      >
        {ordered.map((app, i) => (
          <GridItem
            key={`slot-${i}`}
            app={app}
            healthStatus={app ? health[app.id] : undefined}
            index={i}
            showEmptySlots={showEmptySlots}
            onDeleted={onDeleted}
            onEdited={onEdited}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={{ duration: 200, easing: "ease" }}>
        {activeApp ? (
          <AppItem
            app={activeApp}
            healthStatus={health[activeApp.id]}
            onDeleted={onDeleted}
            onEdited={onEdited}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
