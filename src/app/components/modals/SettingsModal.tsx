"use client";

import { useCallback } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { Field, Label, Description, Switch } from "@headlessui/react";
import PasskeySettings from "../PasskeySettings";
import { useSetting } from "@/hooks/useSetting";
import ModalDialog from "./ModalDialog";

export default NiceModal.create(() => {
  const modal = useModal();
  const handleClose = useCallback(() => modal.remove(), [modal]);
  const [showEmptySlots, setShowEmptySlots] = useSetting("topdash:showEmptySlots", true);

  return (
    <ModalDialog title="Settings" onClose={handleClose}>
      <div className="overflow-y-auto px-6 py-6">
        <Field className="flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <Label className="text-sm font-medium text-neutral-900">Show empty slot placeholders</Label>
            <Description className="mt-1 text-xs text-neutral-500">
              Display dashed borders on empty grid slots during drag.
            </Description>
          </div>
          <Switch
            checked={showEmptySlots}
            onChange={setShowEmptySlots}
            className="group relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-neutral-200 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 data-[checked]:bg-primary"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out group-data-[checked]:translate-x-5"
            />
          </Switch>
        </Field>
        <PasskeySettings />
      </div>
    </ModalDialog>
  );
});