import { beforeEach, it, expect, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import WomenNotes from "../src/components/WomenNotes";

beforeEach(() => { localStorage.clear(); localStorage.setItem("gymak_local_data_owner_v1", "owner"); });

it("the women's notes panel renders the private note box, save and clear", async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(createElement(MemoryRouter, null, createElement(WomenNotes))));
  const box = el.querySelector('[data-testid="women-note-private"]');
  expect(box).toBeTruthy();
  const ta = box.querySelector("textarea");
  expect(ta).toBeTruthy();
  const buttons = [...box.querySelectorAll("button")].map((b) => b.textContent);
  expect(buttons).toContain("احفظ الملاحظة");
  expect(buttons).toContain("امسح الملاحظة");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, "طاقة أقل ونوم قليل");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => [...box.querySelectorAll("button")].find((b) => b.textContent === "احفظ الملاحظة").click());
  expect(JSON.parse(JSON.stringify(localStorage.getItem("gymak_women_note_v1:owner")))).toBe("طاقة أقل ونوم قليل");
  await act(async () => [...box.querySelectorAll("button")].find((b) => b.textContent === "امسح الملاحظة").click());
  expect(localStorage.getItem("gymak_women_note_v1:owner")).toBeNull();
  act(() => root.unmount());
  el.remove();
});
