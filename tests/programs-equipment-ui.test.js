import { it, expect, beforeEach, afterEach } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { createElement } from "react";
import Store from "../src/lib/store/gymakStore";

// The strip on the programs screen: the user says what their gym has, once, and the
// ready-made programs above are built from it.
let container, root;

async function mountPrograms() {
  const { default: Programs } = await import("../src/pages/Programs/Programs.jsx");
  const { MemoryRouter } = await import("react-router-dom");
  const { ThemeProvider } = await import("../src/hooks/useTheme.jsx");
  const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
  const { ToastProvider } = await import("../src/hooks/useToast.jsx");
  const { DialogProvider } = await import("../src/hooks/useDialog.jsx");
  const { AuthProvider } = await import("../src/hooks/useAuth.jsx");
  root = createRoot(container);
  act(() => root.render(createElement(ThemeProvider, null,
    createElement(I18nProvider, null,
      createElement(AuthProvider, null,
        createElement(ToastProvider, null,
          createElement(DialogProvider, null,
            createElement(MemoryRouter, null, createElement(Programs)))))))));
}

const chip = (label) => [...container.querySelectorAll("button.equip-chip")].find((b) => b.textContent.trim() === label);

beforeEach(() => { localStorage.clear(); Store.resetAllData(); container = document.createElement("div"); document.body.append(container); });
afterEach(() => { act(() => root?.unmount()); container.remove(); });

it('shows the equipment strip and says nothing is picked yet', async () => {
  await mountPrograms();
  expect(container.textContent).toContain("أجهزة الجيم اللي عندك");
  expect(container.textContent).toContain("لسه مختارتش أجهزة");
  expect(Store.getEquipment()).toBe(null);
});

it('saves the picked equipment and tells the user what the programs will use', async () => {
  await mountPrograms();
  await act(async () => chip("دمبل").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(Store.getEquipment()).toEqual(["دمبل"]);
  expect(container.textContent).toContain("البرامج هتتبني على دمبل + وزن الجسم");
  expect(chip("دمبل").getAttribute("aria-pressed")).toBe("true");
});

it('turning every choice off means a bodyweight-only gym, not "no answer"', async () => {
  await mountPrograms();
  await act(async () => chip("بار").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(Store.getEquipment()).toEqual(["بار"]);
  await act(async () => chip("بار").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(Store.getEquipment()).toEqual([]);
  expect(container.textContent).toContain("هتتبني على وزن الجسم بس");
});

it('resets back to every equipment type', async () => {
  await mountPrograms();
  await act(async () => chip("كابل").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const reset = [...container.querySelectorAll("button.equip-reset")][0];
  await act(async () => reset.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(Store.getEquipment()).toBe(null);
  expect(container.textContent).toContain("لسه مختارتش أجهزة");
});
