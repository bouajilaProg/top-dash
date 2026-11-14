"use client";

import { useState } from "react";
import { Fingerprint, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function PasskeySettings() {
  const { data: passkeys, isPending, error: loadError } = authClient.useListPasskeys();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [name, setName] = useState("");

  async function addPasskey() {
    if (!window.isSecureContext || !window.PublicKeyCredential) {
      setMessage("Passkeys require HTTPS (or localhost) and a supported browser.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await authClient.passkey.addPasskey({ name: name.trim() || "My passkey" });
      if (result.error) {
        setMessage(result.error.message || "Passkey registration was cancelled or failed. Please try again.");
      } else {
        setName("");
        setMessage("Passkey added. You can now use it on the sign-in screen.");
      }
    } catch {
      setMessage("Could not register a passkey. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removePasskey(id: string) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await authClient.passkey.deletePasskey({ id });
      if (result.error) setMessage(result.error.message || "Could not remove passkey.");
      else setMessage("Passkey removed.");
    } catch {
      setMessage("Could not remove passkey. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 border-t border-black/10 pt-5" aria-labelledby="passkeys-heading">
      <h3 id="passkeys-heading" className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
        <Fingerprint className="h-4 w-4" aria-hidden="true" /> Passkeys
      </h3>
      <p className="mt-2 text-xs text-neutral-500">
        Sign in with Face ID, Touch ID, your device PIN, or a security key. Keep your password as a fallback.
      </p>
      {isPending && <p className="mt-3 text-xs text-neutral-500">Loading passkeys…</p>}
      {loadError && <p role="alert" className="mt-3 text-xs text-error">Could not load passkeys. Reopen Settings to try again.</p>}
      {!isPending && !loadError && !passkeys?.length && <p className="mt-3 text-xs text-neutral-500">No passkeys registered yet.</p>}
      <ul className="mt-3 space-y-2">
        {passkeys?.map((key) => (
          <li key={key.id} className="flex items-center justify-between gap-2 text-sm text-neutral-900">
            <span className="min-w-0 truncate">{key.name || "Passkey"}</span>
            <button type="button" disabled={busy} aria-label={`Remove ${key.name || "passkey"}`}
              className="btn btn-ghost btn-sm text-neutral-600" onClick={() => void removePasskey(key.id)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <label htmlFor="passkey-name" className="mt-4 block text-xs font-medium text-neutral-700">Passkey name</label>
      <input id="passkey-name" value={name} onChange={(event) => setName(event.target.value)}
        maxLength={64} placeholder="e.g. iPhone" disabled={busy}
        className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900" />
      <button type="button" disabled={busy || isPending} onClick={() => void addPasskey()}
        className="btn btn-primary btn-sm mt-3 w-full">
        {busy ? "Please wait…" : "Add a passkey"}
      </button>
      {message && <p role="status" className="mt-3 text-xs text-neutral-700">{message}</p>}
    </section>
  );
}
