// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider, useTheme } from "../src/hooks/useTheme";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let api;
function Probe() { api = useTheme(); return null; }
async function mount() {
  const el = document.createElement("div");
  await act(async () => { createRoot(el).render(React.createElement(ThemeProvider, null, React.createElement(Probe))); });
}
describe("theme preference", () => {
  beforeEach(() => { localStorage.clear(); document.documentElement.removeAttribute("data-theme"); });
  it("is dark for a new user even when the device prefers light", async () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    await mount();
    expect(api.pref).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
  it("keeps a saved light choice and never follows the device", async () => {
    localStorage.setItem("gymak_theme_pref", "light");
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    await mount();
    expect(api.pref).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });
  it("persists a manual choice under the same key", async () => {
    await mount();
    await act(async () => api.setTheme("light"));
    expect(localStorage.getItem("gymak_theme_pref")).toBe("light");
    await act(async () => api.setTheme("system"));
    expect(localStorage.getItem("gymak_theme_pref")).toBe("dark");
  });
});
