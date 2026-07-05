import React, { useMemo } from "react";
import AppItem from "./AppItem";
import type { App } from "@/static/MockData";

interface AppGridProps {
  apps: App[];
  cols: number;
  minRows: number;
  className: string;
  onDeleted: () => void;
  onEdited: () => void;
}

export default function AppGrid({ apps, cols, minRows, className, onDeleted, onEdited }: AppGridProps) {
  const cells = useMemo(() => {
    const byPosition = new Map<number, App>();
    let maxPos = -1;
    for (const app of apps) {
      byPosition.set(app.position, app);
      if (app.position > maxPos) maxPos = app.position;
    }

    const minCells = cols * minRows;
    const totalCells = Math.max(maxPos + 1, minCells);
    const rows = Math.ceil(totalCells / cols);
    const cellCount = rows * cols;

    const list: React.ReactNode[] = [];
    for (let i = 0; i < cellCount; i++) {
      const app = byPosition.get(i);
      list.push(
        <div key={app ? app.id : `empty-${i}`} className="flex h-full w-full items-center justify-center">
          {app ? (
            <AppItem app={app} onDeleted={onDeleted} onEdited={onEdited} />
          ) : (
            <div className="h-full w-full" />
          )}
        </div>
      );
    }
    return list;
  }, [apps, cols, minRows, onDeleted, onEdited]);

  return (
    <div
      className={`grid h-full ${className}`}
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gridAutoRows: "minmax(0, 1fr)",
      }}
    >
      {cells}
    </div>
  );
}
