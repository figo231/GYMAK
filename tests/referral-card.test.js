import { describe, it, expect, vi, beforeEach } from "vitest";
import Store from "../src/lib/store/gymakStore";

const calls = [];
vi.mock("../src/lib/referrals", async () => {
  const actual = await vi.importActual("../src/lib/referrals");
  return {
    ...actual,
    myReferralCode: vi.fn(async () => "KAREEM7"),
    redeemReferral: vi.fn(async (code) => {
      calls.push("redeem:" + code);
      return code === "FRIEND1" ? { ok: true, xp: 100, id: "r1" } : { ok: false, error: "unknown_code" };
    }),
    collectReferralXP: vi.fn(async (store) => { calls.push("collect"); store.addBonusXP(100); return 100; }),
  };
});

const { default: ReferralCard } = await import("../src/pages/Profile/ReferralCard");
const { I18nProvider } = await import("../src/hooks/useI18n.jsx");

describe("referral card", () => {
  beforeEach(() => { calls.length = 0; localStorage.clear(); });

  it("shows my code, redeems a friend's and adds the XP", async () => {
    const { createElement } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react-dom/test-utils");
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => { root.render(createElement(I18nProvider, null, createElement(ReferralCard))); });
    await act(async () => { await Promise.resolve(); });
    expect(el.textContent).toContain("KAREEM7");
    expect(calls).toContain("collect");
    expect(Store.getProfile().xp).toBeGreaterThan(0);

    const input = el.querySelector("input");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { setter.call(input, "friend1"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    const button = el.querySelector("button[type=submit]");
    await act(async () => { button.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    await act(async () => { await Promise.resolve(); });
    expect(calls).toContain("redeem:friend1");
    expect(el.textContent).toContain("XP");
    await act(async () => { root.unmount(); });
    el.remove();
  });

  it("says the code is wrong instead of adding anything", async () => {
    const { createElement } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react-dom/test-utils");
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => { root.render(createElement(I18nProvider, null, createElement(ReferralCard))); });
    await act(async () => { await Promise.resolve(); });
    const before = Store.getProfile().xp;
    const input = el.querySelector("input");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { setter.call(input, "nope99"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    await act(async () => { el.querySelector("button[type=submit]").dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    await act(async () => { await Promise.resolve(); });
    expect(el.querySelector(".ref-msg.bad")).toBeTruthy();
    expect(Store.getProfile().xp).toBe(before);
    await act(async () => { root.unmount(); });
    el.remove();
  });
});

describe("referral card without the referral service", () => {
  it("renders nothing when the server returns no code", async () => {
    const { myReferralCode } = await import("../src/lib/referrals");
    myReferralCode.mockImplementationOnce(async () => { throw new Error("rpc missing"); });
    const { createElement } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react-dom/test-utils");
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => { root.render(createElement(I18nProvider, null, createElement(ReferralCard))); });
    await act(async () => { await Promise.resolve(); });
    expect(el.querySelector(".ref-card")).toBeNull();
    expect(el.textContent).toBe("");
    await act(async () => { root.unmount(); });
    el.remove();
  });
});
