import { describe, it, expect } from "vitest";
import { weeklyReview } from "../src/lib/stats/weekly";

const base = {
  days: 3, sets: 42, tonnage: 0, kcal: null, kcalAvg: null, kcalDelta: null, peakWeight: 60,
  prs: 1, weightDiff: -0.6, waterAvg: 0, waterGoalDays: 0, foodDays: 4, streak: 3,
  prev: { days: 2, sets: 34, tonnage: 0 }, daysDelta: 1, tonnageDelta: null, empty: false,
};

describe("weekly review", () => {
  it("says nothing on an empty week", () => {
    expect(weeklyReview({ ...base, empty: true })).toEqual([]);
  });

  it("explains a weight change as a share of body weight", () => {
    const rows = weeklyReview(base, { weightKg: 75 });
    const weight = rows.find((r) => r.key === "weight");
    expect(weight.change).toContain("نزل");
    expect(weight.why).toContain("0.8%");
  });

  it("flags a jump in volume as bigger than the usual weekly increase", () => {
    const rows = weeklyReview({ ...base, sets: 60, prev: { ...base.prev, sets: 30 } }, { weightKg: 75 });
    const sets = rows.find((r) => r.key === "sets");
    expect(sets.why).toContain("100%");
  });

  it("names the muscle furthest under the weekly target", () => {
    const rows = weeklyReview(base, { muscleSets: { chest: 12, back: 10, legs: 4 }, target: 10 });
    const muscle = rows.find((r) => r.key === "muscle");
    expect(muscle.change).toContain("أرجل");
    expect(muscle.why).toContain("6");
  });

  it("reports a new record with what it beat", () => {
    const rows = weeklyReview(base, { prList: [{ exerciseName: "بنش برس بار", weight: 62.5, prevWeight: 60 }] });
    const pr = rows.find((r) => r.key === "pr");
    expect(pr.change).toContain("بنش برس بار");
    expect(pr.why).toContain("60");
  });
});
