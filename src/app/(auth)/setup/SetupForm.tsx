"use client";

import { useState, type FormEvent } from "react";
import { useActionState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { setupUser } from "@actions/authModule";
import AuthCard from "../AuthCard";

export default function SetupForm() {
  const [state, formAction, isPending] = useActionState(setupUser, {});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const password = form.password.value as string;
    const confirmPassword = form.confirmPassword.value as string;
    if (password !== confirmPassword) {
      e.preventDefault();
      setLocalError("Passwords do not match");
      return;
    }
    setLocalError(null);
  };

  const error = state.error ?? localError;

  return (
    <AuthCard
      title="Set up topDash"
      subtitle="Create the admin account for this dashboard"
    >
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-5">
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
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              minLength={8}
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

        <div className="flex flex-col gap-2">
          <label htmlFor="confirmPassword" className="text-sm font-medium text-base-content/80">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Type your password again"
              required
              minLength={8}
              className="input w-full rounded-xl border border-base-content/10 bg-base-100/70 pr-11 text-base-content placeholder:text-base-content/30 focus:border-primary focus:outline-none transition-colors"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showConfirm ? "Hide password" : "Show password"}
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-base-content/50 transition-colors hover:text-base-content focus:outline-none"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary mt-1 w-full rounded-xl text-base-content transition-all"
        >
          {isPending ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "Create account"
          )}
        </button>
      </form>
    </AuthCard>
  );
}
