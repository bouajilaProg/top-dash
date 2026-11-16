"use client";

import { useCallback } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import AppEditor from "./AppEditor";

export default NiceModal.create(({ onAdded }: { onAdded: () => void }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  return <AppEditor onSaved={onAdded} onClose={close} />;
});
