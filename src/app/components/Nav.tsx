"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ArrowUpRight, LayoutGrid, LoaderCircle, LogOut, Plus, Settings2 } from "lucide-react";
import { logout } from "@actions/authModule";

interface NavProps {
  appCount: number;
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

export default function Nav({ appCount, onAdd, onSettings }: NavProps) {
  return (
    <header className="relative z-20 shrink-0 border-b border-base-content/[0.06] bg-neutral/70 backdrop-blur-xl">
      <nav aria-label="Dashboard" className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:px-10">
        <Link href="/" aria-label="topDash home" className="group flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-base-content/10 bg-base-content/[0.04] text-base-content transition-colors group-hover:bg-base-content/10">
            <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-neutral">
              <ArrowUpRight className="h-2.5 w-2.5 text-accent" strokeWidth={2.5} aria-hidden="true" />
            </span>
          </span>
          <span className="text-[19px] font-semibold tracking-[-0.06em] text-base-content">top<span className="font-normal text-base-content/50">dash</span></span>
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <span className="mr-3 hidden items-center gap-2 text-xs text-base-content/40 md:flex">
            <span className="h-1 w-1 rounded-full bg-base-content/30" aria-hidden="true" />
            {appCount} {appCount === 1 ? "app" : "apps"}
          </span>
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
