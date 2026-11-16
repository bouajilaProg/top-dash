"use client";

import { useCallback, useState } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { Trash2 } from "lucide-react";
import { Button } from "@headlessui/react";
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
      <p className="text-sm leading-relaxed text-neutral-600">Remove <strong className="font-medium text-neutral-900">{app.name}</strong> and its availability history from your dashboard? This can’t be undone.</p>
      <p className="text-xs text-neutral-500">The website itself won’t be affected.</p>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    </div>
    <footer className="flex justify-end gap-2 border-t border-neutral-100 px-6 py-4">
      <Button type="button" onClick={close} disabled={busy} className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Cancel</Button>
      <Button type="button" onClick={() => void confirmDelete()} disabled={busy} className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
        <Trash2 className="h-4 w-4" aria-hidden="true" />{busy ? "Deleting…" : "Delete app"}
      </Button>
    </footer>
  </ModalDialog>;
}

export default NiceModal.create(({ app, onDeleted }: { app: App; onDeleted: () => void }) => {
  const modal = useModal();
  const close = useCallback(() => modal.remove(), [modal]);
  return <DeleteAppConfirmation app={app} onDeleted={onDeleted} onClose={close} />;
});
