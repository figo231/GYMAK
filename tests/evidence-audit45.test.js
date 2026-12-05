import { describe, it, expect } from "vitest";
import { calorieFloor, applyCalorieFloor } from "../src/lib/goalModes";
import { isAdherentDay } from "../src/lib/stats/foodStreak";
import { goalWeightWarning } from "../src/lib/profileLogic";
import { DEFAULT_GOAL, DEFAULT_GOAL_FEMALE } from "../src/lib/water/water";
import { MAX_LOSS_PCT_PER_WEEK, MAX_GAIN_PCT_PER_WEEK } from "../src/lib/stats/goalPath";
import { TIPS } from "../src/lib/content/tips";

describe("release 45 evidence audit", () => {
  it("calorie floor 1200 women / 1500 men", () => {
    expect(calorieFloor("female")).toBe(1200);
    expect(calorieFloor("male")).toBe(1500);
    expect(applyCalorieFloor(1050, "female")).toBe(1200);
    expect(applyCalorieFloor(2000, "female")).toBe(2000);
    expect(applyCalorieFloor(1300, "male")).toBe(1500);
  });
  it("adherence band starts at 80%", () => {
    expect(isAdherentDay({ totalKcal: 1600 }, 2000)).toBe(true);
    expect(isAdherentDay({ totalKcal: 1500 }, 2000)).toBe(false);
  });
  it("goal weight warning under BMI 18.5 only", () => {
    expect(goalWeightWarning(50, 175)).not.toBe("");
    expect(goalWeightWarning(70, 175)).toBe("");
    expect(goalWeightWarning(50, null)).toBe("");
  });
  it("water defaults", () => {
    expect(DEFAULT_GOAL).toBe(2500);
    expect(DEFAULT_GOAL_FEMALE).toBe(2000);
  });
  it("rate caps", () => {
    expect(MAX_LOSS_PCT_PER_WEEK).toBe(1);
    expect(MAX_GAIN_PCT_PER_WEEK).toBe(0.5);
  });
  it("tips carry no banned claims", () => {
    const all = JSON.stringify(TIPS);
    for (const w of ["detox", "ديتوكس", "يسرّع الحرق", "ضعف الالتزام"]) expect(all).not.toContain(w);
  });
});
