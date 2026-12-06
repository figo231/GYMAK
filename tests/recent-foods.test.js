import { describe, it, expect, beforeEach } from "vitest";
import { recentFoods } from "../src/lib/foodLogic";
import Store from "../src/lib/store/gymakStore";

const it_ = (name, kcal, grams = 100) => ({ name, grams, kcal, protein: 1, carbs: 1, fat: 1 });
describe("recent foods", () => {
  it("orders by how often, then newest, and de-duplicates", () => {
    const log = [
      { date: "2026-12-01", items: [it_("rice", 130), it_("egg", 70)] },
      { date: "2026-12-03", items: [it_("rice", 130)] },
      { date: "2026-12-05", items: [it_("egg", 70), it_("tea", 5)] },
    ];
    const r = recentFoods(log, "2026-12-06");
    expect(r.map((x) => x.name)).toEqual(["egg", "rice", "tea"]);
  });
  it("ignores items older than 14 days and bad rows", () => {
    const log = [{ date: "2026-11-01", items: [it_("old", 1)] }, { date: "2026-12-05", items: [{ name: "", kcal: 1 }, null, it_("ok", 1)] }];
    expect(recentFoods(log, "2026-12-06").map((x) => x.name)).toEqual(["ok"]);
  });
  it("respects the limit and returns copies", () => {
    const log = [{ date: "2026-12-05", items: Array.from({ length: 12 }, (_, i) => it_("f" + i, i)) }];
    const r = recentFoods(log, "2026-12-06", { limit: 5 });
    expect(r).toHaveLength(5);
    r[0].kcal = 999;
    expect(log[0].items.some((x) => x.kcal === 999)).toBe(false);
  });
  it("one tap logs a copy of the item into today", () => {
    localStorage.clear();
    const before = Store.getTodayFoodLog().items.length;
    Store.logFoodEntries([it_("rice", 130)]);
    expect(Store.getTodayFoodLog().items.length).toBe(before + 1);
    expect(Store.getFoodLogs().at(-1).items.at(-1).name).toBe("rice");
  });
});
