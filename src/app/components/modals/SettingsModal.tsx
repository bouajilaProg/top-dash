"use client";

import { useCallback } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import Toggle from "@cloudscape-design/components/toggle";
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
        <Toggle
          checked={showEmptySlots}
          onChange={({ detail }) => setShowEmptySlots(detail.checked)}
          description="Display dashed borders on empty grid slots during drag."
        >
          Show empty slot placeholders
        </Toggle>
        <PasskeySettings />
      </div>
    </ModalDialog>
  );
});