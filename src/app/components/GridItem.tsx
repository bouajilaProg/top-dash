"use client";

import { useDroppable, useDndContext } from "@dnd-kit/core";
import type { HealthStatus } from "@/lib/health-check";
import AppItem from "./AppItem";
import { useSetting } from "@/hooks/useSetting";
import type { App } from "@/static/MockData";

interface GridItemProps {
  app: App | null;
  healthStatus?: HealthStatus;
  index: number;
  onDeleted: () => void;
  onEdited: () => void;
}

export default function GridItem({ app, healthStatus, index, onDeleted, onEdited }: GridItemProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${index}`,
    data: { index, isOccupied: !!app },
  });

  const [showEmptySlots] = useSetting("topdash:showEmptySlots", true);

  const { active } = useDndContext();
  const isDragging = !!active;
  const isSelf = active?.id === app?.id;

  const isHoveringEmpty = isOver && !app && showEmptySlots;
  const isHoveringFull = isOver && app && !isSelf;
  const isAvailableSlot = isDragging && !app && !isHoveringEmpty && showEmptySlots;

  return (
    <div
      ref={setNodeRef}
      className="relative flex aspect-square h-full w-full items-center justify-center select-none"
    >
      {app ? (
        /* Occupied Slot - matches original layout flow */
        <div
          className={`w-full h-full transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${isSelf ? "opacity-0 pointer-events-none" : "scale-100 opacity-100"
            } ${isHoveringFull ? "scale-90 opacity-40 blur-[0.5px]" : ""
            }`}
        >
          <AppItem
            app={app}
            healthStatus={healthStatus}
            onDeleted={onDeleted}
            onEdited={onEdited}
          />
        </div>
      ) : (
        /* Empty Slot - Now structured identically to AppItem layout flow to prevent overlaps */
        <div
          className={`w-full h-full flex flex-col items-center justify-start gap-2 md:gap-2.5 transition-all duration-500 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] ${isAvailableSlot || isHoveringEmpty
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
            }`}
        >
          {/* Animated SVG Border Container */}
          <div
            className={`relative h-14 w-14 md:h-20 md:w-20 lg:h-24 lg:w-24 rounded-xl md:rounded-2xl lg:rounded-3xl transition-all duration-500 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${isHoveringEmpty
              ? "bg-base-content/[3%] scale-105"
              : "bg-base-content/[1%] scale-100"
              }`}
          >
            <svg className="w-full h-full absolute inset-0 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <rect
                x="1"
                y="1"
                width="calc(100% - 2px)"
                height="calc(100% - 2px)"
                rx="22%"
                fill="transparent"
                stroke="currentColor"
                className={`text-base-content/10 transition-all duration-300 ${isHoveringEmpty
                  ? "text-base-content/25 stroke-[2px]"
                  : "stroke-[1.5px]"
                  } animate-dash-move`}
                style={{
                  strokeDasharray: "8 4",
                }}
              />
            </svg>
          </div>
          {/* Spacer text that perfectly mirrors AppItem's vertical space */}
          <span className="w-16 md:w-[5.5rem] lg:w-[7rem] text-[9px] md:text-[11px] lg:text-sm leading-tight opacity-0 pointer-events-none select-none">
            -
          </span>
        </div>
      )}
    </div>
  );
}
