import type { ReactNode } from "react";
import { LayoutGrid } from "lucide-react";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="relative w-full max-w-sm rounded-3xl border border-base-content/10 bg-base-200/60 p-8 shadow-2xl shadow-black/40 backdrop-blur-xl">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-content shadow-lg shadow-primary/30">
          <LayoutGrid className="h-7 w-7" strokeWidth={1.75} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-base-content">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-base-content/60">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
