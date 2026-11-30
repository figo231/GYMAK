import { describe, expect, it } from "vitest";
import { parseNumberInput } from "../src/lib/numInput";
import { parseLogForm } from "../src/lib/logLogic";
import { parseWeightForm } from "../src/lib/homeLogic";

describe("numbers typed on an Arabic keyboard", () => {
  it("reads Arabic-Indic digits, the Arabic decimal separator and a comma", () => {
    expect(parseNumberInput("١٢٥")).toBe(125);
    expect(parseNumberInput("٧٥")).toBe(75);
    expect(parseNumberInput("٢٫٥")).toBe(2.5);
    expect(parseNumberInput("1,5")).toBe(1.5);
    expect(parseNumberInput("1.5")).toBe(1.5);
    expect(parseNumberInput("1,234.5")).toBe(1234.5);
    expect(parseNumberInput(" 75 ")).toBe(75);
    expect(parseNumberInput("0")).toBe(0);
  });
  it("rejects junk instead of silently cutting it", () => {
    expect(parseNumberInput("12abc")).toBeNull();
    expect(parseNumberInput("1.2.3")).toBeNull();
    expect(parseNumberInput("")).toBeNull();
    expect(parseNumberInput(null)).toBeNull();
    expect(parseNumberInput(undefined)).toBeNull();
    expect(parseNumberInput(".")).toBeNull();
    expect(parseNumberInput("abc")).toBeNull();
  });
});

describe("logging uses it", () => {
  it("logs 1,5 as 1.5 kg instead of 1 kg", () => {
    const r = parseLogForm({ weight: "1,5", sets: "3", reps: "10" }, (v) => v);
    expect(r.ok).toBe(true);
    expect(r.kg).toBe(1.5);
  });
  it("accepts Arabic digits in the weight and rejects text", () => {
    expect(parseLogForm({ weight: "١٠٠", sets: "3", reps: "10" }, (v) => v).kg).toBe(100);
    const bad = parseLogForm({ weight: "12abc", sets: "3", reps: "10" }, (v) => v);
    expect(bad.ok).toBe(false);
    expect(bad.field).toBe("weight");
  });
  it("weight sheet accepts ٨٠ and a comma decimal", () => {
    const a = parseWeightForm({ weight: "٨٠", bodyFat: "", date: "2026-11-28" }, (v) => v, "2026-11-29");
    expect(a.ok).toBe(true);
    expect(a.kg).toBe(80);
    const b = parseWeightForm({ weight: "80,5", bodyFat: "٢٠", date: "2026-11-28" }, (v) => v, "2026-11-29");
    expect(b.ok).toBe(true);
    expect(b.kg).toBe(80.5);
    expect(b.bodyFat).toBe(20);
  });
});
