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
  const cellCount = cols * minRows;
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  const ordered = useMemo(() => {
    const byPosition = new Map<number, App>();
    for (const app of apps) byPosition.set(app.position, app);
    const list: (App | null)[] = [];
    for (let i = 0; i < cellCount; i++) list.push(byPosition.get(i) ?? null);
    return list;
  }, [apps, cellCount]);

  const activeApp = useMemo(() => apps.find((app) => app.id === activeId), [apps, activeId]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const overData = over.data.current;
    if (!overData) return;

    // Disallow dropping on an occupied slot
    if (overData.isOccupied) return;

    const targetIndex = overData.index as number;
    
    // Find the app being dragged
    const draggedApp = apps.find((a) => a.id === active.id);
    if (!draggedApp) return;

    // Update position of the dragged app
    const updatedApps = apps.map((app) =>
      app.id === draggedApp.id ? { ...app, position: targetIndex } : app
    );

    onReorder(updatedApps);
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
        className={`grid h-full ${className}`}
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridAutoRows: "minmax(0, 1fr)",
        }}
      >
        {ordered.map((app, i) => (
          <GridItem
            key={`slot-${i}`}
            app={app}
            index={i}
            onDeleted={onDeleted}
            onEdited={onEdited}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 200, easing: "ease" }}>
        {activeApp ? (
          <AppItem
            app={activeApp}
            onDeleted={onDeleted}
            onEdited={onEdited}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
