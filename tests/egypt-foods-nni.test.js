import { describe, it, expect } from "vitest";
import { EGYPT_FOODS } from "../src/lib/store/egyptFoods";
import { NNI_FOODS } from "../src/lib/store/egyptFoodsNni";

// The NNI rows were read from a machine-readable transcription of the Egyptian
// food-composition tables, not from the printed book. These checks are how a
// transcription slip shows up: every row has to hold together as food.
describe("Egyptian foods from a published table", () => {
  it("adds a real number of table foods", () => {
    expect(NNI_FOODS.length).toBeGreaterThanOrEqual(100);
  });

  it("marks every row as coming from the table, and the recipe file as estimates", () => {
    for (const f of NNI_FOODS) expect(f.src, f.en).toBe("nni");
    for (const f of EGYPT_FOODS) expect(["nni", "recipe"]).toContain(f.src);
    expect(EGYPT_FOODS.filter((f) => f.src === "recipe").length).toBe(98);
  });

  it("has usable numbers on every row", () => {
    for (const f of NNI_FOODS) {
      expect(f.names.length, f.en).toBeGreaterThan(0);
      for (const n of f.names) expect(n.trim().length, f.en).toBeGreaterThan(0);
      for (const k of ["kcal", "protein", "carbs", "fat"]) {
        expect(Number.isFinite(f.per100[k]), f.en + "." + k).toBe(true);
        expect(f.per100[k], f.en + "." + k).toBeGreaterThanOrEqual(0);
      }
      expect(f.per100.kcal, f.en).toBeGreaterThan(0);
      if (f.pieceWeight !== undefined) expect(f.pieceWeight).toBeGreaterThan(0);
    }
  });

  it("holds together under Atwater 4/4/9", () => {
    const bad = [];
    for (const f of NNI_FOODS) {
      const { kcal, protein, carbs, fat } = f.per100;
      const calc = 4 * protein + 4 * carbs + 9 * fat;
      if (Math.abs(calc - kcal) / kcal > 0.3) bad.push(f.names[0] + " " + kcal + " vs " + Math.round(calc));
    }
    expect(bad).toEqual([]);
  });

  it("never gives two foods the same Arabic name", () => {
    const seen = new Map();
    for (const f of EGYPT_FOODS) for (const n of f.names) seen.set(n, (seen.get(n) || 0) + 1);
    expect([...seen.entries()].filter(([, c]) => c > 1)).toEqual([]);
  });

  it("keeps the Egyptian database at the size the welcome page advertises", () => {
    expect(EGYPT_FOODS.length).toBe(235);
  });
});
