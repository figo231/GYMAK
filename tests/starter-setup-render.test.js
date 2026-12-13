// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";

vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));
const user = { id: "00000000-0000-4000-8000-000000000001" };
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user, isPasswordRecovery: false }) }));

import Store from "../src/lib/store/gymakStore";
import { I18nProvider } from "../src/hooks/useI18n";
import { ToastProvider } from "../src/hooks/useToast";
import { DialogProvider } from "../src/hooks/useDialog";
import StarterSetup from "../src/pages/Programs/StarterSetup";
import { loadStarterSetup } from "../src/lib/starterProgramDraft";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mount() {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(h(MemoryRouter, { initialEntries: ["/programs/setup"] }, h(I18nProvider, null, h(ToastProvider, null, h(DialogProvider, null, h(StarterSetup))))));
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
  localStorage.setItem("gymak_local_data_owner_v1", user.id);
  Store.invalidateCache();
  Store.resetAllData();
  document.body.innerHTML = "";
});

describe("the starting-program screen", () => {
  it("walks weight and activity to an applied program, and keeps the answers on the device", async () => {
    const { el, root } = mount();
    expect(el.textContent).toContain("برنامج البداية");
    expect(el.textContent).toContain("خطوة 1 من 3");

    type(el.querySelector('input[type="number"]'), "78");
    await click(byText(el, "التالي"));
    expect(el.textContent).toContain("نشاطك اليومي");

    await click(el.querySelector('input[type="radio"][value="moderate"]').closest("label"));
    await click(byText(el, "التالي"));
    expect(el.textContent).toContain("البرنامج المقترح");
    expect(el.textContent).toContain("Upper Lower");

    // Not applied until the note is accepted.
    await click(byText(el, "طبّق البرنامج"));
    expect(Store.getActiveProgram()).toBe(null);
    expect(el.textContent).toContain("راجع التنبيه ووافق عليه الأول");

    const ack = [...el.querySelectorAll('input[type="checkbox"]')].pop();
    await click(ack);
    await click(byText(el, "طبّق البرنامج"));

    expect(Store.getActiveProgram().id).toBe("upper-lower");
    expect(el.textContent).toContain("برنامجك جاهز");
    const saved = loadStarterSetup(user.id);
    expect(saved.status).toBe("done");
    expect(saved.programId).toBe("upper-lower");
    expect(saved.answers).toMatchObject({ weight: "78", activity: "moderate", ack: true });
    // The weight is nowhere in the synced app state.
    expect(JSON.stringify(Store.getRawStateForSync())).not.toContain("78");
    act(() => root.unmount());
  });

  it("stops at a specialist when the medical question is flagged", async () => {
    const { el, root } = mount();
    type(el.querySelector('input[type="number"]'), "80");
    await click(byText(el, "التالي"));
    await click(el.querySelector('input[type="radio"][value="low"]').closest("label"));
    const medical = [...el.querySelectorAll('input[type="checkbox"]')][0];
    await click(medical);
    await click(byText(el, "التالي"));

    expect(el.textContent).toContain("الحالة دي محتاجة مختص");
    expect(el.querySelector('[data-testid="starter-specialist"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="starter-review"]')).toBe(null);
    expect(Store.getActiveProgram()).toBe(null);
    expect(loadStarterSetup(user.id).status).toBe("specialist");
    act(() => root.unmount());
  });

  it("is skippable at the first step and comes back where it stopped", async () => {
    const first = mount();
    type(first.el.querySelector('input[type="number"]'), "91");
    await click(byText(first.el, "بعدين"));
    expect(loadStarterSetup(user.id).answers.weight).toBe("91");
    act(() => first.root.unmount());

    const again = mount();
    expect(again.el.querySelector('input[type="number"]').value).toBe("91");
    act(() => again.root.unmount());
  });
});
