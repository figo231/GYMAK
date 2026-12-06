import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { plateBreakdown, warmupSets } from "../src/lib/loadTools";

describe("plate calculator", () => {
  it("60 kg = bar + 20 per side", () => { const r = plateBreakdown(60, "kg"); expect(r.plates).toEqual([20]); expect(r.achieved).toBe(60); expect(r.short).toBe(0); });
  it("100 kg = 40 per side = 25 + 15", () => { expect(plateBreakdown(100).plates).toEqual([25, 15]); });
  it("82.5 kg uses 2.5 plates", () => { const r = plateBreakdown(82.5); expect(r.plates).toEqual([25, 5, 1.25]); expect(r.achieved).toBe(82.5); });
  it("reports what it cannot reach", () => { const r = plateBreakdown(61); expect(r.achieved).toBe(60); expect(r.short).toBe(1); });
  it("lb: 225 = bar 45 + 45 per side", () => { const r = plateBreakdown(225, "lb"); expect(r.plates).toEqual([45, 45]); expect(r.achieved).toBe(225); });
  it("rejects below the bar and junk", () => { expect(plateBreakdown(15).error).toBe("below_bar"); expect(plateBreakdown("x").error).toBe("invalid"); expect(plateBreakdown(-5).error).toBe("invalid"); });
});
describe("warm-up sets", () => {
  it("ramps 50/70/85 percent in 2.5 kg steps, all below the working weight", () => {
    expect(warmupSets(100, "kg")).toEqual([{ weight: 50, reps: 8, pct: 50 }, { weight: 70, reps: 5, pct: 70 }, { weight: 85, reps: 3, pct: 85 }]);
  });
  it("never goes under the empty bar for barbell lifts and drops duplicates", () => {
    const w = warmupSets(40, "kg", { barbell: true });
    expect(w.every((s) => s.weight >= 20 && s.weight < 40)).toBe(true);
    expect(new Set(w.map((s) => s.weight)).size).toBe(w.length);
  });
  it("gives nothing for junk or zero", () => { expect(warmupSets(0)).toEqual([]); expect(warmupSets("abc")).toEqual([]); });
  it("copy says the percentages are practice, not a study", () => {
    expect(fs.readFileSync("src/components/LoadTools.jsx", "utf8")).toContain("مش نتيجة دراسة");
  });
});
