import { describe, it, expect } from "vitest";
import { WOMEN_TEMPLATES } from "../src/lib/content/womenContent.js";

describe("home programs have a progressive row", () => {
  for (const id of ["w-home-glutes", "w-home-full-3"]) {
    it(id + " has a row on at least 2 days and at most 6 exercises a day", () => {
      const days = WOMEN_TEMPLATES[id];
      const rowDays = days.filter((d) => d.exerciseIds.includes("one-arm-dumbbell-row"));
      expect(rowDays.length).toBeGreaterThanOrEqual(2);
      for (const d of days) expect(d.exerciseIds.length).toBeLessThanOrEqual(6);
    });
  }
});
