"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Fingerprint, Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import AuthCard from "../AuthCard";

const sessionError = "Your session could not be verified. Allow cookies for this site and try again.";

const subscribeToHydration = () => () => {};

async function openDashboard() {
  const { data } = await authClient.getSession({ fetchOptions: { cache: "no-store" } });
  if (!data?.user) return false;

  window.location.replace("/");
  return true;
}

export default function LoginForm() {
  const isHydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passkeyPending, setPasskeyPending] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  async function signInWithPasskey() {
    if (!window.isSecureContext || !window.PublicKeyCredential) {
      setPasskeyError("Passkeys require HTTPS (or localhost) and a supported browser. You can still use your password.");
      return;
    }
    setPasskeyPending(true);
    setPasskeyError(null);
    try {
      const result = await authClient.signIn.passkey();
      if (result.error) {
        setPasskeyError(result.error.message || "Passkey sign-in was cancelled or failed. Try again or use your password.");
      } else if (!(await openDashboard())) {
        setPasskeyError(sessionError);
      }
    } catch {
      setPasskeyError("Could not sign in with a passkey. Try again or use your password.");
    } finally {
      setPasskeyPending(false);
    }
  }

  const passwordRef = useRef<HTMLInputElement>(null);

  async function signInWithPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsPending(true);
    setError(null);
    try {
      const result = await authClient.signIn.username({
        username: String(form.get("name") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
      if (result.error) {
        switch (result.error.status) {
          case 401:
          case 422:
            setError("Invalid credentials");
            if (passwordRef.current) passwordRef.current.value = "";
            break;
          case 403:
            setError("Sign-in was blocked. Open the dashboard at its configured address and try again.");
            break;
          case 429:
            setError("Too many attempts. Please try again later.");
            break;
          default:
            setError("Could not sign in. Please try again.");
        }
      } else if (!(await openDashboard())) {
        setError(sessionError);
      }
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to open your dashboard"
    >
      <button type="button" onClick={() => void signInWithPasskey()} disabled={!isHydrated || passkeyPending || isPending}
        className="btn btn-outline mb-3 w-full rounded-xl">
        <Fingerprint className="h-5 w-5" aria-hidden="true" />
        {passkeyPending ? "Waiting for your device…" : "Sign in with a passkey"}
      </button>
      <p className="mb-5 text-center text-xs text-base-content/60">Use Face ID, Touch ID, a device PIN, or a security key. Add your first passkey in Settings.</p>
      {passkeyError && <p role="alert" className="mb-4 text-sm text-error">{passkeyError}</p>}
      <form method="post" onSubmit={signInWithPassword} className="flex flex-col gap-5">
        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error animate-in fade-in slide-in-from-top-1"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium text-base-content/80">
            Username
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="username"
            placeholder="admin"
            required
            className="input w-full rounded-xl border border-base-content/10 bg-base-100/70 text-base-content placeholder:text-base-content/30 focus:border-primary focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-sm font-medium text-base-content/80">
            Password
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              required
              className="input w-full rounded-xl border border-base-content/10 bg-base-100/70 pr-11 text-base-content placeholder:text-base-content/30 focus:border-primary focus:outline-none transition-colors"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-base-content/50 transition-colors hover:text-base-content focus:outline-none"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={!isHydrated || isPending || passkeyPending}
          className="btn btn-primary mt-1 w-full rounded-xl text-base-content transition-all"
        >
          {isPending ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "Sign in"
          )}
        </button>
      </form>
    </AuthCard>
  );
}
