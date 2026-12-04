import { beforeEach, describe, expect, it } from "vitest";
let S;
beforeEach(async () => { localStorage.clear(); S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); });
describe("anterior/posterior program", () => {
  it("has 4 days, A/P alternating, every exercise resolves and none repeats", () => {
    const p = S.getPrograms().find((x) => x.id === "anterior-posterior");
    expect(p).toBeTruthy();
    const days = S.getProgramDays("anterior-posterior");
    expect(days.map((d) => d.title)).toEqual(["أمامي 1 (قوة)", "خلفي 1 (قوة)", "أمامي 2 (تضخيم)", "خلفي 2 (تضخيم)"]);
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
