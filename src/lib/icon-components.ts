import { icons, GitFork, type LucideIcon } from "lucide-react";

// Lucide no longer ships the Github brand icon; keep saved selections usable.
export const appIconComponents: Partial<Record<string, LucideIcon>> = {
  ...icons,
  Github: GitFork,
};
