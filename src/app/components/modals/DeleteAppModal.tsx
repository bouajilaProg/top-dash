"use client";

import { useCallback, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import Button from "@cloudscape-design/components/button";
import Alert from "@cloudscape-design/components/alert";
import type { App } from "@/static/MockData";
import { deleteApp } from "@actions/appModule";
import ModalDialog from "./ModalDialog";

export function DeleteAppConfirmation({ app, onDeleted, onClose: close }: { app: App; onDeleted: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData(); form.set("id", app.id);
      const result = await deleteApp(form);
      if (!result.success) { setError(result.error || "Could not delete app."); return; }
      onDeleted();
      close();
    } catch { setError("Could not delete app. Please try again."); }
    finally { setBusy(false); }
  }

  return <ModalDialog title="Delete app?" onClose={close} busy={busy}>
    <div className="space-y-3 px-6 py-5">
      <p className="text-sm leading-relaxed text-base-content/80">Remove <strong className="font-medium text-base-content">{app.name}</strong> and its availability history from your dashboard? This can’t be undone.</p>
      <p className="text-xs text-base-content/70">The website itself won’t be affected.</p>
      {error && <div role="alert"><Alert type="error">{error}</Alert></div>}
    </div>
    <footer className="flex justify-end gap-2 border-t border-base-content/15 px-6 py-4">
      <Button formAction="none" onClick={close} disabled={busy}>Cancel</Button>
      <Button formAction="none" onClick={() => void confirmDelete()} loading={busy} variant="primary" iconName="remove">
        {busy ? "Deleting…" : "Delete app"}
      </Button>
    </footer>
  </ModalDialog>;
}

export default NiceModal.create(({ app, onDeleted }: { app: App; onDeleted: () => void }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  return <DeleteAppConfirmation app={app} onDeleted={onDeleted} onClose={close} />;
});
