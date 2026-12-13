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
import ExercisePicker from "../src/pages/Exercises/ExercisePicker";
import HiddenExercises from "../src/pages/Exercises/HiddenExercises";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mount(node) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(h(MemoryRouter, { initialEntries: ["/exercises/picker"] }, h(I18nProvider, null, h(ToastProvider, null, h(DialogProvider, null, node)))));
  });
  return { el, root };
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", "00000000-0000-4000-8000-000000000001");
  Store.invalidateCache();
  Store.resetAllData();
  document.body.innerHTML = "";
});

describe("the picker screen", () => {
  it("renders the library and hides an exercise from its card button", async () => {
    const { el, root } = mount(h(ExercisePicker));
    expect(el.textContent).toContain("اختار تمارينك");
    const buttons = el.querySelectorAll("button.ex-hide-btn");
    expect(buttons.length).toBeGreaterThan(10);
    const label = buttons[0].getAttribute("aria-label");
    expect(label).toContain("من مكتبتك من غير حذف");
    await act(async () => { buttons[0].dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    const hidden = Store.getHiddenExerciseIds();
    expect(hidden).toHaveLength(1);
    // Still listed here (that is how a mistake gets undone), now marked «مخفي».
    expect(el.querySelectorAll("button.ex-hide-btn[aria-pressed='true']").length).toBe(1);
    expect(Store.getExercises().some((e) => e.id === hidden[0])).toBe(false);
    act(() => root.unmount());
  });
});

describe("the hidden screen", () => {
  it("lists what is hidden and restores it with one tap", async () => {
    Store.setExerciseHidden("goblet-squat", true);
    const { el, root } = mount(h(HiddenExercises));
    expect(el.textContent).toContain("المخفي");
    expect(el.textContent).toContain("1");
    const restore = el.querySelector("button.ex-hide-btn[aria-pressed='true']");
    expect(restore.getAttribute("aria-label")).toContain("رجّع");
    await act(async () => { restore.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(Store.getHiddenExerciseIds()).toEqual([]);
    expect(Store.getExercises().some((e) => e.id === "goblet-squat")).toBe(true);
    act(() => root.unmount());
  });

  it("shows an empty state when nothing is hidden", () => {
    const { el, root } = mount(h(HiddenExercises));
    expect(el.textContent).toContain("مفيش تمارين مخفية");
    act(() => root.unmount());
  });
});
