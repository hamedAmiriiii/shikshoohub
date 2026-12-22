"use client";

import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import { applySenfThemeMode, readSenfThemeMode, type SenfThemeMode } from "./senfTheme";
import { useEffect, useState } from "react";

export default function SenfThemeToggle() {
  const [mode, setMode] = useState<SenfThemeMode>("light");

  useEffect(() => {
    const next = readSenfThemeMode();
    setMode(next);
    applySenfThemeMode(next);
  }, []);

  const toggle = () => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    applySenfThemeMode(next);
  };

  return (
    <button
      type="button"
      className="senf-theme-toggle"
      onClick={toggle}
      aria-label={mode === "dark" ? "حالت روشن" : "حالت تیره"}
      title={mode === "dark" ? "حالت روشن" : "حالت تیره"}
    >
      {mode === "dark" ? <LightModeOutlinedIcon fontSize="small" /> : <DarkModeOutlinedIcon fontSize="small" />}
    </button>
  );
}
