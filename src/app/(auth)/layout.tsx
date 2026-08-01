import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-neutral">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-base-100/30 to-base-300/10" />
      <main className="relative z-10 flex flex-1 items-center justify-center p-6">
        {children}
      </main>
    </div>
  );
}
