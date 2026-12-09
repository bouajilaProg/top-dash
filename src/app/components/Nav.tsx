"use client";

import { useState, useTransition } from "react";
import TopNavigation from "@cloudscape-design/components/top-navigation";
import { applyMode, Mode } from "@cloudscape-design/global-styles";
import { logout } from "@actions/authModule";
import { themes, themeCookie, type ThemePreset } from "@/lib/theme";

interface NavProps {
  onSettings: () => void;
  onAdd: () => void;
  onCompact: () => Promise<void>;
  username: string;
  initialTheme: ThemePreset;
}

export default function Nav({ onSettings, onAdd, onCompact, username, initialTheme }: NavProps) {
  const [theme, setTheme] = useState(initialTheme);
  const [signingOut, startSignOut] = useTransition();

  function selectTheme(id: string) {
    if (id !== "light" && id !== "dark" && id !== "midnight") return;
    document.body.dataset.theme = id;
    applyMode(id === "light" ? Mode.Light : Mode.Dark);
    document.cookie = `${themeCookie}=${id}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setTheme(id);
  }

  return (
    <header className="relative z-20 shrink-0">
      <TopNavigation
        identity={{ href: "/", logo: { src: "/dashtop-logo.png", alt: "Dashtop" } }}
        i18nStrings={{ overflowMenuTriggerText: "More", overflowMenuTitleText: "All actions" }}
        utilities={[
          { type: "button", text: "Add app", iconName: "add-plus", onClick: onAdd },
          { type: "button", text: "Fill voids", iconName: "shrink", onClick: () => void onCompact() },
          { type: "button", text: "Settings", iconName: "settings", onClick: onSettings },
          {
            type: "menu-dropdown",
            iconName: "light-dark",
            text: `Theme: ${themes[theme]}`,
            title: "Theme",
            items: Object.entries(themes).map(([id, text]) => ({
              id,
              text,
              type: "checkbox",
              checked: id === theme,
            })),
            onItemClick: ({ detail }) => selectTheme(detail.id),
          },
          {
            type: "menu-dropdown",
            text: username,
            title: username,
            iconName: "user-profile",
            items: [{ id: "sign-out", text: signingOut ? "Signing out…" : "Sign out", disabled: signingOut }],
            onItemClick: () => startSignOut(logout),
          },
        ]}
      />
    </header>
  );
}
