"use client";

import { type ReactNode } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Description,
} from "@headlessui/react";
import { X } from "lucide-react";

export default function ModalDialog({
  title,
  description,
  children,
  onClose,
  busy = false,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
}) {
  return (
    <Dialog
      open={true}
      onClose={() => {
        if (!busy) onClose();
      }}
      className="relative z-50"
    >
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity duration-300 ease-out data-[closed]:opacity-0"
      />

      <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
          <DialogPanel
            transition
            className={`w-[calc(100%-2rem)] sm:w-full overflow-hidden rounded-3xl border border-neutral-200 bg-white p-0 text-left text-neutral-900 shadow-2xl transition-all duration-300 ease-out data-[closed]:scale-95 data-[closed]:opacity-0 ${
              wide ? "max-w-3xl" : "max-w-md"
            }`}
          >
            <div className="flex max-h-[90dvh] flex-col">
              <header className="flex shrink-0 items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
                <div>
                  <DialogTitle className="text-lg font-semibold tracking-tight">
                    {title}
                  </DialogTitle>
                  {description && (
                    <Description className="mt-1 text-sm text-neutral-500">
                      {description}
                    </Description>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  aria-label={`Close ${title.toLowerCase()}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </header>
              {children}
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}
