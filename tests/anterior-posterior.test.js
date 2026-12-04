import { beforeEach, describe, expect, it } from "vitest";
let S;
beforeEach(async () => { localStorage.clear(); S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); });
describe("anterior/posterior program", () => {
  it("has 4 days, A/P alternating, every exercise resolves and none repeats", () => {
    const p = S.getPrograms().find((x) => x.id === "anterior-posterior");
    expect(p).toBeTruthy();
    const days = S.getProgramDays("anterior-posterior");
    expect(days.map((d) => d.title)).toEqual(["Anterior 1 (قوة)", "Posterior 1 (قوة)", "Anterior 2 (تضخيم)", "Posterior 2 (تضخيم)"]);
    expect(p.dayChips).toEqual(days.map((d) => d.title));
    const ids = days.flatMap((d) => d.exercises.map((e) => e.id));
    expect(ids.length).toBe(24);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("applies and rotates through the 4 days", () => {
    S.applyProgram("anterior-posterior");
    expect(S.getProgramRotation().count).toBe(4);
  });
});
describe("anterior/posterior 6-day and images", () => {
  it("6-day has 6 alternating days, no repeats, and every exercise has frames", async () => {
    const S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData();
    const { getExerciseFrames } = await import("../src/lib/exerciseImages.js");
    for (const [id, n] of [["anterior-posterior", 4], ["anterior-posterior-6", 6]]) {
      const days = S.getProgramDays(id);
      expect(days.length).toBe(n);
      const ids = days.flatMap((d) => d.exercises.map((e) => e.id));
      expect(ids.length).toBe(n * 6);
      expect(new Set(ids).size).toBe(ids.length);
      days.forEach((d, i) => expect(d.title.startsWith(i % 2 ? "Posterior" : "Anterior")).toBe(true));
      for (const x of ids) expect(getExerciseFrames(x), x).toBeTruthy();
    }
  });
});
