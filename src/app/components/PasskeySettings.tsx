"use client";

import { useState } from "react";
import Button from "@cloudscape-design/components/button";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import Icon from "@cloudscape-design/components/icon";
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
      <h3 id="passkeys-heading" className="flex items-center gap-2 text-sm font-semibold text-base-content">
        <Icon name="key" /> Passkeys
      </h3>
      <p className="mt-2 text-xs text-base-content/70">
        Sign in with Face ID, Touch ID, your device PIN, or a security key. Keep your password as a fallback.
      </p>
      {isPending && <p className="mt-3 text-xs text-base-content/70">Loading passkeys…</p>}
      {loadError && <p role="alert" className="mt-3 text-xs text-error">Could not load passkeys. Reopen Settings to try again.</p>}
      {!isPending && !loadError && !passkeys?.length && <p className="mt-3 text-xs text-base-content/70">No passkeys registered yet.</p>}
      <ul className="mt-3 space-y-2">
        {passkeys?.map((key) => (
          <li key={key.id} className="flex items-center justify-between gap-2 text-sm text-base-content">
            <span className="min-w-0 truncate">{key.name || "Passkey"}</span>
            <Button formAction="none" variant="icon" iconName="remove" disabled={busy}
              ariaLabel={`Remove ${key.name || "passkey"}`} onClick={() => void removePasskey(key.id)} />
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-3">
        <FormField label="Passkey name">
          <Input value={name} onChange={({ detail }) => setName(detail.value)}
            nativeInputAttributes={{ maxLength: 64 }} placeholder="e.g. iPhone" disabled={busy} />
        </FormField>
        <Button formAction="none" loading={busy} disabled={isPending} onClick={() => void addPasskey()}>
          Add a passkey
        </Button>
      </div>
      {message && <p role="status" className="mt-3 text-xs text-base-content/85">{message}</p>}
    </section>
  );
}
