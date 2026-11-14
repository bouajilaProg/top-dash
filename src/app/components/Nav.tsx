"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { LoaderCircle, LogOut, Plus, Settings2 } from "lucide-react";
import { logout } from "@actions/authModule";

interface NavProps {
  onAdd: () => void;
  onSettings: () => void;
}

const utilityButton = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base-content/50 transition-colors hover:bg-base-content/5 hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={pending ? "Signing out" : "Sign out"}
      title="Sign out" className={`${utilityButton} disabled:opacity-40`}>
      {pending ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
        : <LogOut className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}

export default function Nav({ onAdd, onSettings }: NavProps) {
  return (
    <header className="relative z-20 shrink-0 border-b border-base-content/[0.06] bg-neutral/70 backdrop-blur-xl">
      <nav aria-label="Dashboard" className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:px-10">
        <Link href="/" aria-label="topDash home" className="shrink-0 rounded-lg text-xl font-normal text-base-content focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          topDash
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={onAdd} aria-label="Add app" title="Add app"
            className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-base-content px-3 text-sm font-medium text-neutral shadow-sm transition-colors hover:bg-base-content/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3.5">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">Add app</span>
          </button>
          <button type="button" onClick={onSettings} aria-label="Settings" title="Settings" className={utilityButton}>
            <Settings2 className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden="true" />
          </button>
          <div className="ml-0.5 border-l border-base-content/10 pl-1.5 sm:ml-1 sm:pl-2">
            <form action={logout}><SignOutButton /></form>
          </div>
        </div>
      </nav>
    </header>
  );
}
