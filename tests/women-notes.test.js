import { describe, it, expect } from "vitest";
import { WOMEN_NOTES, WOMEN_NOTES_GATE_AR, WOMEN_NOTES_GATE_EN } from "../src/lib/content/womenNotes";
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync("public/landing/science-data.json", "utf8"));

describe("women notes", () => {
  it("has a cycle note and a pregnancy note, in both languages", () => {
    // The original two come first; the 2026-12-27 batch adds four more (iron, bone,
    // pelvic floor, low energy), all held to the same shape by the loop below.
    expect(WOMEN_NOTES.map((n) => n.id)).toEqual(["cycle", "pregnancy", "iron", "bone", "pelvic-floor", "low-energy", "calcium", "vitamin-d", "protein", "water", "caffeine", "around-training"]);
    for (const n of WOMEN_NOTES) {
      expect(n.titleAr.length).toBeGreaterThan(3);
      expect(n.titleEn.length).toBeGreaterThan(3);
      expect(n.bodyAr.length).toBeGreaterThan(80);
      expect(n.bodyEn.length).toBeGreaterThan(80);
    }
  });
  it("every note carries a real https source that is also in the science library", () => {
    for (const n of WOMEN_NOTES) {
      expect(n.source.url.startsWith("https://")).toBe(true);
      expect(n.source.label.length).toBeGreaterThan(10);
      expect(data.some((c) => c.url === n.source.url)).toBe(true);
    }
  });
  it("gates to a doctor in both languages", () => {
    expect(WOMEN_NOTES_GATE_AR).toContain("دكتورتك");
    expect(WOMEN_NOTES_GATE_EN.toLowerCase()).toContain("doctor");
    expect(WOMEN_NOTES_GATE_EN.toLowerCase()).toContain("not a diagnosis");
  });
  it("does not claim cycle-based training works", () => {
    const cycle = WOMEN_NOTES.find((n) => n.id === "cycle");
    expect(cycle.bodyAr).toContain("مفيش دليل قوي");
    expect(cycle.bodyEn).toContain("no strong evidence");
  });
});
