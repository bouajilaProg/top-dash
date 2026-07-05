"use client";

import React, { useMemo } from "react";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import GridItem from "./GridItem";
import type { App } from "@/static/MockData";

interface AppGridProps {
  apps: App[];
  cols: number;
  minRows: number;
  className: string;
  onDeleted: () => void;
  onEdited: () => void;
  onReorder: (apps: App[]) => void; // apps with updated `position` after a drag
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
  // Fixed-size grid: always cols * minRows cells, regardless of app count/positions.
  const cellCount = cols * minRows;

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

  const items = useMemo(
    () => ordered.map((app, i) => (app ? app.id : `empty-${i}`)),
    [ordered]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.indexOf(active.id as string);
    const newIndex = items.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;

    const newOrdered = arrayMove(ordered, oldIndex, newIndex);
    const reorderedApps = newOrdered
      .map((app, index) => (app ? { ...app, position: index } : null))
      .filter((app): app is App => app !== null);

    onReorder(reorderedApps);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items} strategy={rectSortingStrategy}>
        <div
          className={`grid h-full ${className}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridAutoRows: "minmax(0, 1fr)",
          }}
        >
          {ordered.map((app, i) => (
            <GridItem
              key={app ? app.id : `empty-${i}`}
              app={app}
              index={i}
              onDeleted={onDeleted}
              onEdited={onEdited}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
