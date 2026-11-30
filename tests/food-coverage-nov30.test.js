import { beforeEach, describe, expect, it, vi } from "vitest";
let S;
beforeEach(async () => { localStorage.clear(); vi.resetModules(); S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); });
const g = (t) => Object.fromEntries(S.parseFood(t).map((i) => [i.name, i.grams]));

describe("generic Egyptian foods that used to be missing", () => {
  it("counts plain cheese instead of dropping it", () => {
    expect(g("رغيف وجبنة")).toEqual({ "رغيف": 90, "جبنة": 30 });
    expect(g("2 قطعة جبنة")).toEqual({ "جبنة": 60 });
    expect(g("جبنة")).toEqual({ "جبنة": 30 });
  });
  it("keeps the specific cheeses winning over the generic one", () => {
    expect(g("جبنة بيضاء")).toEqual({ "جبنة بيضاء": 100 });
    expect(g("جبنة قريش")).toEqual({ "جبنة قريش": 100 });
    expect(S.parseFood("جبنة بيضاء")).toHaveLength(1);
  });
  it("recognises the other common words", () => {
    for (const w of ["رنجة", "شوربة", "تين", "بسلة", "لوبيا", "قرنبيط", "كاليماري"]) {
      const items = S.parseFood(w);
      expect(items, w).toHaveLength(1);
      expect(items[0].kcal, w).toBeGreaterThan(0);
    }
  });
});

describe("portions: a fraction of a piece, and pieces of meat", () => {
  it("half and quarter of a whole chicken", () => {
    expect(g("فرخة كاملة")).toEqual({ "فرخة كاملة": 1000 });
    expect(g("نص فرخة")).toEqual({ "فرخة": 500 });
    expect(g("ربع فرخة")).toEqual({ "فرخة": 250 });
    expect(g("نصف دجاجة")).toEqual({ "دجاجة": 500 });
  });
  it("half a chicken with cheese in one meal", () => {
    expect(g("نص فرخة مشوية وجبنة")).toEqual({ "فرخة": 500, "جبنة": 30 });
  });
  it("pieces of meat and liver now have a weight", () => {
    expect(g("قطعتين لحم بقري")).toEqual({ "لحم بقري": 240 });
    expect(g("قطعتين كبدة")).toEqual({ "كبدة": 200 });
    expect(g("2 قطعة لحمة مفرومة")).toEqual({ "لحمة مفرومة": 200 });
  });
  it("explicit grams still beat the piece weight", () => {
    expect(g("200 جم لحم")).toEqual({ "لحم": 200 });
    expect(g("نص كيلو فراخ مشوية")).toEqual({ "فراخ مشوية": 500 });
  });
});
