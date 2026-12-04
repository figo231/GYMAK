import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { createElement } from "react";
import { quickMacros, CALC_GOALS } from "../src/lib/macroCalc";

describe("quick macro estimate", () => {
  it("turns weight and goal into calories and the three macros", () => {
    const r = quickMacros({ weight: 80, goal: "maintain", gender: "male" });
    expect(r.maintenance).toBe(2560);
    expect(r.kcal).toBe(2560);
    expect(r.protein).toBe(144);
    expect(r.fat).toBe(Math.round((2560 * 0.25) / 9));
    expect(Math.abs(r.protein * 4 + r.carbs * 4 + r.fat * 9 - r.kcal)).toBeLessThanOrEqual(4);
  });

  it("applies the goal the same way the store does", () => {
    expect(quickMacros({ weight: 80, goal: "cut", gender: "male" }).kcal).toBe(2160);
    expect(quickMacros({ weight: 80, goal: "cut", gender: "male" }).protein).toBe(160);
    expect(quickMacros({ weight: 80, goal: "bulk", gender: "male" }).kcal).toBe(2860);
    expect(quickMacros({ weight: 60, goal: "cut", gender: "female" }).kcal).toBe(1340);
    expect(quickMacros({ weight: 60, goal: "cut", gender: "female" }).protein).toBe(120);
  });

  it("keeps fat at 0.6 g/kg even when 25% of the calories is less", () => {
    const r = quickMacros({ weight: 120, goal: "cut", gender: "female" });
    expect(r.fat).toBe(Math.max(72, Math.round((r.kcal * 0.25) / 9)));
  });

  it("rejects impossible weights and goals the person cannot pick", () => {
    for (const weight of ["", "abc", 20, 300, null]) expect(quickMacros({ weight, goal: "cut", gender: "male" }).error).toBe("weight");
    expect(quickMacros({ weight: 80, goal: "glutes", gender: "male" }).error).toBe("goal");
    expect(quickMacros({ weight: 80, goal: "nonsense", gender: "male" }).error).toBe("goal");
  });

  it("offers maintain plus every goal mode, and hides women-only goals for men", () => {
    expect(CALC_GOALS.map((g) => g.key)).toEqual(["maintain", "bulk", "cut", "tone", "glutes", "recomp"]);
    expect(CALC_GOALS.filter((g) => !g.only || g.only === "male").map((g) => g.key)).not.toContain("glutes");
  });
});

describe("calculator agrees with the store targets", () => {
  let S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
    S.saveWeight(80);
  });

  it("same calories and protein as the food page for every goal mode", async () => {
    const { quickMacros: qm } = await import("../src/lib/macroCalc");
    for (const mode of ["bulk", "cut", "recomp"]) {
      S.setGoalMode(mode);
      const r = qm({ weight: 80, goal: mode, gender: S.getProfile().gender });
      expect(r.kcal).toBe(S.getDailyCalorieTarget());
      expect(r.protein).toBe(S.getProteinTarget());
    }
  });
});

describe("calculator sheet", () => {
  let container, root, S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
    S.saveWeight(80);
    S.setGoalMode("cut");
    container = document.createElement("div");
    document.body.appendChild(container);
  });
  afterEach(() => { act(() => root.unmount()); container.remove(); });

  it("prefills the last weight and the current goal, and never writes to the account", async () => {
    const { default: MacroCalculator } = await import("../src/pages/Food/MacroCalculator.jsx");
    const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
    root = createRoot(container);
    await act(async () => { root.render(createElement(I18nProvider, null, createElement(MacroCalculator, { onClose: () => {} }))); });
    const input = container.querySelector(".mc-field input");
    expect(Number(input.value)).toBe(80);
    expect(container.querySelector(".mc-goals .on").textContent).toBe("تنشيف");
    expect(container.querySelector(".mc-kcal b").textContent).toBe("2160");
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, "90");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(container.querySelector(".mc-kcal b").textContent).toBe("2480");
    expect(S.getGoalMode()).toBe("cut");
    expect(S.getLatestWeight().weight).toBe(80);
    expect(S.getDailyCalorieTarget()).toBe(2160);
  });
});
