import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { createElement, act } from "react";
import { createRoot } from "react-dom/client";
import { daysSinceLastWorkout, inactivityNotification, INACTIVITY_ID, INACTIVITY_DAYS } from "../src/lib/push/inactivity";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() - n); return iso(d); };

describe("days since the last workout", () => {
  it("counts whole days and ignores junk", () => {
    const now = new Date(2026, 11, 4, 22, 0);
    expect(daysSinceLastWorkout([daysAgo(2, now)], now)).toBe(2);
    expect(daysSinceLastWorkout([daysAgo(9, now), daysAgo(1, now), "x", null], now)).toBe(1);
    expect(daysSinceLastWorkout([daysAgo(0, now)], now)).toBe(0);
  });
  it("returns null with no history at all", () => {
    expect(daysSinceLastWorkout([], new Date())).toBeNull();
    expect(daysSinceLastWorkout(null, new Date())).toBeNull();
  });
});

describe("the third-day notification", () => {
  const now = new Date(2026, 11, 4, 10, 0);

  it("lands three days after the last workout at the chosen time", () => {
    const n = inactivityNotification({ trainedDates: [daysAgo(1, now)], now, time: "19:00" });
    expect(n.id).toBe(INACTIVITY_ID);
    expect(n.at.getDate()).toBe(6);
    expect(n.at.getHours()).toBe(19);
    expect(n.at.getMinutes()).toBe(0);
    expect(n.body).toContain("3 أيام");
  });

  it("is armed from the day of a workout too", () => {
    const n = inactivityNotification({ trainedDates: [daysAgo(0, now)], now, time: "08:30" });
    expect(n.at.getDate()).toBe(7);
    expect(n.at.getHours()).toBe(8);
  });

  it("stays silent once the person is already past the third day", () => {
    expect(inactivityNotification({ trainedDates: [daysAgo(INACTIVITY_DAYS, now)], now })).toBeNull();
    expect(inactivityNotification({ trainedDates: [daysAgo(9, now)], now })).toBeNull();
  });

  it("stays silent with no history, and speaks English when asked", () => {
    expect(inactivityNotification({ trainedDates: [], now })).toBeNull();
    const en = inactivityNotification({ trainedDates: [daysAgo(2, now)], now, lang: "en" });
    expect(en.body).toMatch(/10 minutes/);
  });

  it("falls back to 19:00 for a broken time", () => {
    const n = inactivityNotification({ trainedDates: [daysAgo(1, now)], now, time: "25:99" });
    expect(n.at.getHours()).toBe(19);
  });
});

describe("dashboard comeback card", () => {
  let container, root, S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    vi.doMock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "owner" }, loading: false }) }));
    vi.doMock("../src/hooks/useToast", () => ({ useToast: () => () => {} }));
    S = (await import("../src/lib/store/gymakStore")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
    container = document.createElement("div");
    document.body.appendChild(container);
  });
  afterEach(() => { if (root) act(() => root.unmount()); container.remove(); vi.doUnmock("../src/hooks/useAuth"); vi.doUnmock("../src/hooks/useToast"); });

  const mount = async () => {
    const { default: Dashboard } = await import("../src/pages/Dashboard/Dashboard");
    const { MemoryRouter } = await import("react-router-dom");
    const { ThemeProvider } = await import("../src/hooks/useTheme.jsx");
    const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
    const { DialogProvider } = await import("../src/hooks/useDialog.jsx");
    root = createRoot(container);
    await act(async () => { root.render(createElement(ThemeProvider, null, createElement(I18nProvider, null, createElement(DialogProvider, null, createElement(MemoryRouter, null, createElement(Dashboard)))))); });
  };

  it("offers a 10-minute workout after three days off and adds it to today", async () => {
    const state = JSON.parse(localStorage.getItem("gymak_state_v1") || "{}");
    state.workoutDays = [daysAgo(4)];
    localStorage.setItem("gymak_state_v1", JSON.stringify(state));
    S.invalidateCache();
    await mount();
    const card = container.querySelector('[data-testid="comeback-card"]');
    expect(card).toBeTruthy();
    expect(card.textContent).toContain("4");
    const btn = [...card.querySelectorAll("button")][0];
    await act(async () => { btn.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(S.getTodayPlanIds().length).toBeGreaterThanOrEqual(3);
  });

  it("stays away for someone who trained today", async () => {
    const state = JSON.parse(localStorage.getItem("gymak_state_v1") || "{}");
    state.workoutDays = [daysAgo(4), daysAgo(0)];
    localStorage.setItem("gymak_state_v1", JSON.stringify(state));
    S.invalidateCache();
    await mount();
    expect(container.querySelector('[data-testid="comeback-card"]')).toBeNull();
  });
});
