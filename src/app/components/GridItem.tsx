"use client";

import { useDroppable, useDndContext } from "@dnd-kit/core";
import AppItem from "./AppItem";
import type { App } from "@/static/MockData";

interface GridItemProps {
  app: App | null;
  index: number;
  onDeleted: () => void;
  onEdited: () => void;
}

export default function GridItem({ app, index, onDeleted, onEdited }: GridItemProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${index}`,
    data: { index, isOccupied: !!app },
  });
  
  const { active } = useDndContext();
  const isSelf = active?.id === app?.id;

  const isHoveringEmpty = isOver && !app;
  const isHoveringFull = isOver && app && !isSelf;

  return (
    <div
      ref={setNodeRef}
      className={`flex h-full w-full items-center justify-center rounded-2xl transition-all duration-200 ${
        isHoveringEmpty ? "bg-base-200/50 scale-105" : ""
      } ${
        isHoveringFull ? "bg-error/20 animate-pulse" : ""
      }`}
    >
      {app ? (
        <AppItem
          app={app}
          onDeleted={onDeleted}
          onEdited={onEdited}
        />
      ) : (
        <div className="h-full w-full" />
      )}
    </div>
  );
}
