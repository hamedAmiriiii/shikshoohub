"use client";

import { useEffect } from "react";
import { applySenfThemeMode, clearSenfThemeMode, readSenfThemeMode } from "./senfTheme";
import "./senf-ui.css";

export default function SenfThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.removeAttribute("data-admin-theme");
    applySenfThemeMode(readSenfThemeMode());
    return () => {
      clearSenfThemeMode();
    };
  }, []);

  return <>{children}</>;
}
