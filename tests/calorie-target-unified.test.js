import { describe, it, expect, beforeEach } from "vitest";
import Store from "../src/lib/store/gymakStore";
import { setActiveOwner, guidedTargetFor } from "../src/lib/guidedTarget";
import { createMealPlanner, saveMealPlanner } from "../src/lib/mealPlannerDraft";
import { dietAssessment } from "../src/lib/guidedDiet";

const answers = { goal: "lose", age: "30", sex: "male", height: "175", weight: "80", activity: "light", meals: 4, style: "mixed", budget: "economy", allergies: [], avoid: [], medical: false, ack: true };
const day = { meals: [{ slot: "x", name: "x", kcal: 500, items: [{ name: "x", grams: 100, kcal: 500, protein: 20 }] }], kcal: 500, protein: 20 };
const days = Array.from({ length: 7 }, () => JSON.parse(JSON.stringify(day)));

describe("one calorie target", () => {
  beforeEach(() => { localStorage.clear(); setActiveOwner(null); });
  it("without a saved wizard plan the old weight-and-gender number is unchanged", () => {
    Store.setGender("male");
    Store.addWeight(80);
    const before = Store.getDailyCalorieTarget();
    setActiveOwner("u1");
    expect(Store.getDailyCalorieTarget()).toBe(before);
    expect(guidedTargetFor("u1")).toBe(null);
  });
  it("with a saved wizard plan the plan target is the daily target, and only for that owner", () => {
    const a = dietAssessment(answers);
    expect(a.target).toBeGreaterThan(1500);
    const plan = { ...createMealPlanner(days, a.target, 0), guided: answers };
    saveMealPlanner("u1", plan);
    setActiveOwner("u1");
    expect(Store.getDailyCalorieTarget()).toBe(a.target);
    setActiveOwner("u2");
    expect(Store.getDailyCalorieTarget()).not.toBe(a.target);
  });
  it("ignores a non-wizard plan or an out-of-range target", () => {
    saveMealPlanner("u3", createMealPlanner(days, 2200, 0));
    expect(guidedTargetFor("u3")).toBe(null);
    saveMealPlanner("u4", { ...createMealPlanner(days, 900, 0), guided: answers });
    expect(guidedTargetFor("u4")).toBe(null);
  });
});
