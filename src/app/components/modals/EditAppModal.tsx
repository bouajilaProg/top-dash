"use client";

import { useCallback } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import type { App } from "@/static/MockData";
import AppEditor from "./AppEditor";

export default NiceModal.create(({ app, onEdited }: { app: App; onEdited: () => void }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  return <AppEditor app={app} onSaved={onEdited} onClose={close} />;
});
