export const SENF_THEME_STORAGE_KEY = "senf_theme_mode";
export type SenfThemeMode = "light" | "dark";

export function readSenfThemeMode(): SenfThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem(SENF_THEME_STORAGE_KEY);
  if (stored === "dark" || stored === "light") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applySenfThemeMode(mode: SenfThemeMode) {
  document.documentElement.setAttribute("data-senf-theme", mode);
  localStorage.setItem(SENF_THEME_STORAGE_KEY, mode);
}

export function clearSenfThemeMode() {
  document.documentElement.removeAttribute("data-senf-theme");
}
