import React from "react";
import AppItem from "./AppItem";
import type { App } from "@/static/MockData";

interface GridItemProps {
  app: App | null;
  index: number;
  onDeleted: () => void;
  onEdited: () => void;
}

export default function GridItem({ app, index, onDeleted, onEdited }: GridItemProps) {
  return (
    <div
      key={app ? app.id : `empty-${index}`}
      className="flex h-full w-full items-center justify-center"
    >
      {app ? (
        <AppItem
          app={app}
          onDeleted={onDeleted}
          onEdited={onEdited}
          sortableIndex={{ id: app.id, index }}
        />
      ) : (
        <div className="h-full w-full" />
      )}
    </div>
  );
}
