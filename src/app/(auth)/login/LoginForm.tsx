"use client";

import { useState } from "react";
import { useActionState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { loginUser } from "@actions/authModule";
import AuthCard from "../AuthCard";

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginUser, {});
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to open your dashboard"
    >
      <form action={formAction} className="flex flex-col gap-5">
        {state.error && (
          <p
            role="alert"
            className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
          >
            {state.error}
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
            className="input w-full rounded-xl border border-base-content/10 bg-base-100/70 text-base-content placeholder:text-base-content/30 focus:border-primary focus:outline-none"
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
              autoComplete="current-password"
              placeholder="Your password"
              required
              className="input w-full rounded-xl border border-base-content/10 bg-base-100/70 pr-11 text-base-content placeholder:text-base-content/30 focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-base-content/50 transition-colors hover:text-base-content"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary mt-1 rounded-xl text-base-content"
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
