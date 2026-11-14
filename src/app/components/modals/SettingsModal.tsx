"use client";

import { useCallback, useEffect } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { X } from "lucide-react";
import PasskeySettings from "../PasskeySettings";
import { useSetting } from "@/hooks/useSetting";

export default NiceModal.create(() => {
  const modal = useModal();
  const handleClose = useCallback(() => modal.remove(), [modal]);

  const [showEmptySlots, setShowEmptySlots] = useSetting("topdash:showEmptySlots", true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative flex w-full max-w-md max-h-[90dvh] overflow-y-auto flex-col rounded-2xl border border-black/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-black/5 px-6 py-4">
          <h2 className="text-lg font-semibold text-neutral-900">Settings</h2>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-6">
          <label className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-neutral-900">Show empty slot placeholders</span>
            <input
              type="checkbox"
              checked={showEmptySlots}
              onChange={(e) => setShowEmptySlots(e.target.checked)}
              className="toggle toggle-sm toggle-primary border-neutral-400 bg-neutral-200 text-neutral-500 checked:border-primary checked:bg-primary/10 checked:text-primary"
            />
          </label>
          <p className="mt-1 text-xs text-neutral-500">
            Display dashed borders on empty grid slots during drag.
          </p>
          <PasskeySettings />
        </div>
      </div>
    </div>
  );
});