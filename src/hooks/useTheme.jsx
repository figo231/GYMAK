import { createContext, useContext, useEffect, useMemo, useState } from "react";

/* Theme preference is intentionally NOT stored via gymakStore/localStorage
   "gymak_..." app-state key — it's pure client UI preference, not app data,
   so it never touches the synced state shape or Supabase payloads.
   Own key, own concern. */
const STORAGE_KEY = "gymak_theme_pref"; // "light" | "dark". Dark is the default. A saved choice never follows the device.
const ThemeContext = createContext(null);

function getStoredPref() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeProvider({ children }) {
  const [pref, setPref] = useState(getStoredPref); // user's chosen mode
  const resolved = pref === "light" ? "light" : "dark";

  // Apply to <html data-theme="..."> — tokens.css keys off this attribute.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolved);

    // Keep the PWA status-bar / task-switcher color in sync with the
    // resolved theme (mobile browsers read this on each change).
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#0B0E13" : "#F5F5F7");
  }, [pref, resolved]);

  const setTheme = (next) => {
    setPref(next === "light" ? "light" : "dark");
    try {
      localStorage.setItem(STORAGE_KEY, next === "light" ? "light" : "dark");
    } catch {
      /* private-browsing / storage disabled — in-memory state still works */
    }
  };

  const value = useMemo(() => ({ pref, theme: resolved, setTheme }), [pref, resolved]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
