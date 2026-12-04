import { beforeEach, describe, expect, it, vi } from "vitest";
let S;
beforeEach(async () => {
  localStorage.clear(); vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); S.setOwnerView(true);
});
const sets = (days, label) => days.reduce((n, d) => n + d.exercises.filter((e) => e.muscleLabel.includes(label)).reduce((m, e) => m + e.sets, 0), 0);
describe("men's programs after the evidence review", () => {
  it("Strength 5x5 shows real 5x5 for squat, bench, row, press and 1x5 for deadlift", () => {
    const days = S.getProgramDays("strength-5x5");
    const find = (d, id) => days[d].exercises.find((e) => e.id === id);
    for (const [d, id] of [[0, "squat-barbell"], [0, "bench-press-barbell"], [0, "barbell-row"], [1, "squat-barbell"], [1, "shoulder-press-barbell"], [2, "squat-barbell"]]) {
      expect([find(d, id).sets, find(d, id).reps]).toEqual([5, 5]);
    }
    expect([find(1, "deadlift").sets, find(1, "deadlift").reps]).toEqual([1, 5]);
  });
  it("the library default for the same lifts is untouched (other programs still show it)", () => {
    const ppl = S.getProgramDays("push-pull-legs");
    const squat = ppl[2].exercises.find((e) => e.id === "squat-barbell");
    expect(squat.sets).not.toBe(undefined);
    expect([squat.sets, squat.reps]).not.toEqual([5, 5]);
  });
  it("hamstrings get at least 9 direct sets a week in PPL, Arnold and Upper Lower", () => {
    for (const id of ["push-pull-legs", "arnold-split", "upper-lower"]) expect(sets(S.getProgramDays(id), "فخذ خلفي") + sets(S.getProgramDays(id), "أرجل خلفية")).toBeGreaterThanOrEqual(9);
  });
  it("fat loss keeps core under a quarter of its sets", () => {
    const days = S.getProgramDays("fat-loss");
    const all = days.reduce((n, d) => n + d.exercises.reduce((m, e) => m + e.sets, 0), 0);
    const core = days.reduce((n, d) => n + d.exercises.filter((e) => e.muscle === "core").reduce((m, e) => m + e.sets, 0), 0);
    expect(core / all).toBeLessThan(0.25);
  });
  it("every program stays inside the per-day limits", () => {
    for (const p of S.getAllPrograms()) for (const d of S.getProgramDays(p.id)) {
      expect(d.exercises.length).toBeLessThanOrEqual(6);
      expect(d.exercises.reduce((n, e) => n + e.sets, 0)).toBeLessThanOrEqual(22);
      expect(d.exercises.filter((e) => e.muscle === "legs").length).toBeLessThanOrEqual(5);
      expect(new Set(d.exercises.map((e) => e.id)).size).toBe(d.exercises.length);
    }
  });
});
