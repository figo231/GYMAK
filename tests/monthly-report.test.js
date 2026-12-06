import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildMonthly, monthlyRows, monthlyHeadline, MONTH_DAYS } from "../src/lib/stats/monthly";

const fakeStore = (over = {}) => ({
  getWorkoutDaysInRange: () => 14,
  getSetsInRange: () => 210,
  getTonnage: () => 41000,
  getRecentPRs: () => [
    { date: "2099-01-01", exerciseName: "سكوات", weight: 100 },
    { date: "2000-01-01", exerciseName: "بنش", weight: 80 },
  ],
  getWeightDiffOverDays: () => ({ diff: -1.6, from: 88, to: 86.4 }),
  getWeightHistory: () => [{ date: "2099-01-02", weight: 86.4 }],
  getFoodLogs: () => ({ "2099-01-02": { items: [{ kcal: 500 }] } }),
  getKcalInRange: () => 15000,
  getNutritionAdherentDays: () => 9,
  ...over,
});

describe("monthly report data", () => {
  beforeEach(() => vi.useRealTimers());

  it("counts only the PRs inside the window", () => {
    const m = buildMonthly(fakeStore());
    expect(m.prs).toBe(1);
    expect(m.topPr).toEqual({ name: "سكوات", weight: 100 });
    expect(m.days).toBe(MONTH_DAYS);
  });

  it("averages calories over the days that have food logged, not over thirty", () => {
    const m = buildMonthly(fakeStore());
    expect(m.loggedFoodDays).toBe(1);
    expect(m.kcalAvg).toBe(15000);
  });

  it("leaves a figure empty instead of printing a fake zero", () => {
    const m = buildMonthly(fakeStore({ getWeightDiffOverDays: () => null, getFoodLogs: () => ({}), getKcalInRange: () => null, getWorkoutDaysInRange: () => 0, getSetsInRange: () => 0 }));
    const rows = monthlyRows(m);
    expect(rows.find((r) => r.key === "weight").value).toBe("مفيش قياسين");
    expect(rows.find((r) => r.key === "kcal").value).toBe("—");
    expect(rows.find((r) => r.key === "kcal").note).toBe("مسجلش أكل الشهر ده");
  });

  it("says the month is empty rather than congratulating an empty month", () => {
    const m = buildMonthly({ getWorkoutDaysInRange: () => 0, getSetsInRange: () => 0, getTonnage: () => 0, getRecentPRs: () => [], getWeightHistory: () => [], getFoodLogs: () => {} });
    expect(m.empty).toBe(true);
    expect(monthlyHeadline(m)).toContain("لسه فاضي");
  });

  it("reads a weight drop as a drop, not as an absolute", () => {
    const rows = monthlyRows(buildMonthly(fakeStore()));
    expect(rows.find((r) => r.key === "weight").value).toBe("−1.6");
  });
});
