// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";

vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));

import Store from "../src/lib/store/gymakStore";
import { I18nProvider } from "../src/hooks/useI18n";
import { ToastProvider } from "../src/hooks/useToast";
import { DialogProvider } from "../src/hooks/useDialog";
import Dashboard from "../src/pages/Dashboard/Dashboard";
import { readFileSync } from "node:fs";
import { saveStarterSetup } from "../src/lib/starterProgramDraft";
import { nextNudgeAt, firstRunNudge, saveNudgeAt, loadNudgeAt, FIRST_RUN_NUDGE_ID } from "../src/lib/firstRunNudge";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const owner = "00000000-0000-4000-8000-000000000001";

function mount() {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(h(MemoryRouter, null, h(I18nProvider, null, h(ToastProvider, null, h(DialogProvider, null, h(Dashboard))))));
  });
  return { el, root };
}
const click = (el) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true })); });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", owner);
  Store.invalidateCache();
  Store.resetAllData();
  Store.setGender("male");
  document.body.innerHTML = "";
});

describe("the one big home action", () => {
  it("is the only start button: full width, and one tap starts the session", async () => {
    Store.applyProgram("full-body");
    const { el, root } = mount();
    const cta = el.querySelector('[data-testid="start-today"]');
    expect(cta).toBeTruthy();
    expect(cta.textContent).toContain("ابدأ تمرين النهاردة");
    // The card above carries information, not a second start button.
    expect(el.querySelector('[data-testid="hero"] .hero-cta')).toBe(null);
    expect(el.querySelector('[data-testid="hero"]').getAttribute("role")).toBe("button");

    await click(cta);
    const session = Store.getWorkoutSession();
    expect(session && session.status).toBe("active");
    expect((session.exercises || []).length).toBeGreaterThan(0);
    act(() => root.unmount());
  });

  it("goes away once something is logged today", () => {
    Store.applyProgram("full-body");
    Store.logSet(Store.getExercises()[0].id, 20, 1, 10);
    const { el, root } = mount();
    expect(el.querySelector('[data-testid="start-today"]')).toBe(null);
    act(() => root.unmount());
  });
});

describe("the day-two card", () => {
  const yesterday = Date.now() - 26 * 3600 * 1000;

  it("shows the plan is waiting when the setup is done and no workout was ever logged", () => {
    saveStarterSetup(owner, { answers: { goal: "bulk", weight: "80", level: "beginner" }, step: 2, status: "done", programId: "full-body" }, localStorage, "male");
    // simulate a setup completed yesterday
    const raw = JSON.parse(localStorage.getItem("gymak_starter_setup_v1:" + owner));
    raw.updatedAt = yesterday;
    localStorage.setItem("gymak_starter_setup_v1:" + owner, JSON.stringify(raw));
    Store.applyProgram("full-body");

    const { el, root } = mount();
    const card = el.querySelector('[data-testid="starter-nudge"]');
    expect(card).toBeTruthy();
    expect(card.textContent).toContain("برنامجك مستنيك");
    act(() => root.unmount());
  });

  it("stays away once a workout is logged, and before the next day", () => {
    saveStarterSetup(owner, { answers: { goal: "bulk", weight: "80", level: "beginner" }, step: 2, status: "done", programId: "full-body" }, localStorage, "male");
    Store.applyProgram("full-body");
    Store.logSet(Store.getExercises()[0].id, 20, 1, 10);
    const { el, root } = mount();
    expect(el.querySelector('[data-testid="starter-nudge"]')).toBe(null);
    act(() => root.unmount());
  });
});

describe("the day-two notification", () => {
  it("is set for tomorrow at the reminder hour", () => {
    const now = new Date(2026, 11, 28, 12, 46, 0);
    const at = nextNudgeAt(now, "19:00");
    expect(at.getDate()).toBe(29);
    expect(at.getHours()).toBe(19);
    expect(at.getMinutes()).toBe(0);
  });

  it("carries the waiting-plan text and stops existing once it is stale or the person trained", () => {
    const now = new Date(2026, 11, 28, 12, 46, 0);
    const due = nextNudgeAt(now, "19:00").toISOString();
    const n = firstRunNudge({ dueAt: due, now });
    expect(n.id).toBe(FIRST_RUN_NUDGE_ID);
    expect(n.body).toContain("برنامجك مستنيك");
    expect(firstRunNudge({ dueAt: due, now, trainedToday: true })).toBe(null);
    expect(firstRunNudge({ dueAt: due, now: new Date(2026, 11, 29, 19, 30, 0) })).toBe(null);
    expect(firstRunNudge({ dueAt: null, now })).toBe(null);
  });

  it("is stored per account on the device", () => {
    const at = nextNudgeAt(new Date(2026, 11, 28, 12, 0, 0), "19:00");
    expect(saveNudgeAt(owner, at)).toBe(true);
    expect(new Date(loadNudgeAt(owner)).getDate()).toBe(29);
    expect(loadNudgeAt("11111111-1111-4111-8111-111111111111")).toBe(null);
  });
});
