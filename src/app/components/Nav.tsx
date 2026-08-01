"use client";

import { useCallback } from "react";
import { LogOut } from "lucide-react";
import { logout } from "@actions/authModule";

export default function Nav() {
  const handleLogout = useCallback(() => {
    void logout();
  }, []);

  return (
    <nav className="flex items-center justify-between p-6">
      <div className="text-xl font-bold tracking-tighter text-base-content">
        TopDash
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-ghost btn-sm gap-2 rounded-xl text-base-content/70 hover:text-base-content"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
        <div className="avatar placeholder">
          <div className="w-8 rounded-full bg-neutral text-neutral-content">
            <span className="text-xs">TD</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
