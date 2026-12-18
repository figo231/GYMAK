import { createContext, useContext, useEffect, useMemo, useState } from "react";

/* Theme preference is intentionally NOT stored via gymakStore/localStorage
   "gymak_..." app-state key — it's pure client UI preference, not app data,
   so it never touches the synced state shape or Supabase payloads.
   Own key, own concern. */
const STORAGE_KEY = "gymak_theme_pref"; // "light" | "dark" | "system"
const ThemeContext = createContext(null);

function getStoredPref() {
  // Dark is the app's default look; "system" stays available as an explicit choice.
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
}

function systemPrefersDark() {
  return typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({ children }) {
  const [pref, setPref] = useState(getStoredPref); // user's chosen mode
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // Track system changes live so "system" mode updates without reload.
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const resolved = pref === "system" ? (systemDark ? "dark" : "light") : pref;

  // Apply to <html data-theme="..."> — tokens.css keys off this attribute.
  // Called from the effect below and, synchronously, from setTheme so a tap in
  // the appearance sheet repaints the whole app at once instead of waiting for
  // the next render or a reopen of the sheet.
  function applyTheme(nextPref, nextResolved) {
    const root = document.documentElement;
    if (nextPref === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", nextPref);
    }
    // Native widgets (selects, scrollbars, form controls) follow the same mode.
    root.style.colorScheme = nextResolved === "dark" ? "dark" : "light";

    // Keep the PWA status-bar / task-switcher color in sync with the
    // resolved theme (mobile browsers read this on each change).
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", nextResolved === "dark" ? "#0B0E13" : "#F5F5F7");
  }

  useEffect(() => {
    applyTheme(pref, resolved);
  }, [pref, resolved]);

  const setTheme = (next) => {
    const nextResolved = next === "system" ? (systemDark ? "dark" : "light") : next;
    applyTheme(next, nextResolved);
    setPref(next);
    try {
      if (next === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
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
