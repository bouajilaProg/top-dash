export const themeCookie = "topdash-theme";

export const themes = {
  dark: "Dark",
  light: "Light",
  midnight: "Midnight",
} as const;

export type ThemePreset = keyof typeof themes;

export function parseTheme(value: string | undefined): ThemePreset {
  return value === "light" || value === "midnight" ? value : "dark";
}
