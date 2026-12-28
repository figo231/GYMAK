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
import FirstRunSetup from "../src/components/FirstRunSetup";
import { loadStarterSetup } from "../src/lib/starterProgramDraft";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const owner = "00000000-0000-4000-8000-000000000001";

function mount(props = {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(h(MemoryRouter, { initialEntries: ["/"] }, h(I18nProvider, null, h(FirstRunSetup, { owner, ...props }))));
  });
  return { el, root };
}

const click = (el) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
const byText = (root, text) => [...root.querySelectorAll("button, a, label")].find((n) => (n.textContent || "").includes(text));
function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  act(() => { setter.call(input, value); input.dispatchEvent(new Event("input", { bubbles: true })); });
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", owner);
  Store.invalidateCache();
  Store.resetAllData();
  Store.setGender("male");
  document.body.innerHTML = "";
});

describe("the three-question first run", () => {
  it("walks goal, weight and level to an applied program with no extra confirmation", async () => {
    const done = vi.fn();
    const { el, root } = mount({ onDone: done });

    expect(el.textContent).toContain("هدفك إيه؟");
    expect(el.textContent).toContain("خطوة 1 من 3");

    await click(byText(el, "تنشيف"));
    expect(el.textContent).toContain("وزنك كام؟");

    type(el.querySelector('input[type="number"]'), "78");
    await click(byText(el, "التالي"));
    expect(el.textContent).toContain("مستواك إيه؟");

    await click(byText(el, "مبتدئ"));

    // Three answers in: the plan exists before any further tap.
    expect(Store.getActiveProgram()).toBeTruthy();
    expect(Store.getActiveProgram().id).toBe("fat-loss");
    expect(Store.getGoalMode()).toBe("cut");
    expect(el.textContent).toContain("برنامجك جاهز");
    expect(el.querySelector('[data-testid="first-run-ready"]')).toBeTruthy();

    const saved = loadStarterSetup(owner, localStorage, "male");
    expect(saved.status).toBe("done");
    expect(saved.programId).toBe("fat-loss");
    expect(saved.answers).toMatchObject({ goal: "cut", weight: "78", level: "beginner" });

    await click(el.querySelector('[data-testid="first-run-continue"]'));
    expect(done).toHaveBeenCalledWith({ done: true, programId: "fat-loss" });
    act(() => root.unmount());
  });

  it("stops at a specialist when the medical question is flagged", async () => {
    const { el, root } = mount();
    await click(byText(el, "تنشيف"));
    type(el.querySelector('input[type="number"]'), "80");
    await click(byText(el, "التالي"));
    await click(el.querySelector('input[type="checkbox"]'));
    await click(byText(el, "مبتدئ"));

    expect(el.textContent).toContain("الحالة دي محتاجة مختص");
    expect(el.querySelector('[data-testid="first-run-specialist"]')).toBeTruthy();
    expect(Store.getActiveProgram()).toBe(null);
    expect(loadStarterSetup(owner, localStorage, "male").status).toBe("specialist");
    act(() => root.unmount());
  });

  it("refuses an impossible weight and stays on the step", async () => {
    const { el, root } = mount();
    await click(byText(el, "تنشيف"));
    type(el.querySelector('input[type="number"]'), "3");
    await click(byText(el, "التالي"));
    expect(el.textContent).toContain("اكتب وزنك بالكيلو");
    expect(el.textContent).toContain("وزنك كام؟");
    act(() => root.unmount());
  });

  it("can be skipped, and the answers are kept on the device", async () => {
    const done = vi.fn();
    const { el, root } = mount({ onDone: done });
    await click(byText(el, "تنشيف"));
    type(el.querySelector('input[type="number"]'), "91");
    await click(byText(el, "تخطي"));
    expect(done).toHaveBeenCalledWith({ skipped: true });
    const saved = loadStarterSetup(owner, localStorage, "male");
    expect(saved.status).toBe("asked");
    expect(saved.answers.weight).toBe("91");
    act(() => root.unmount());
  });

  it("asks the same three questions in the embedded settings screen", async () => {
    const { el, root } = mount({ embedded: true });
    expect(el.textContent).toContain("هدفك إيه؟");
    expect(el.querySelector(".fr-screen")).toBe(null);
    act(() => root.unmount());
  });
});
