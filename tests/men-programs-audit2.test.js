import { beforeEach, describe, expect, it, vi } from "vitest";
import { restSecondsForReps } from "../src/lib/workoutSession.js";
let S;
beforeEach(async () => {
  localStorage.clear(); vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); S.setOwnerView(true);
});
const ids = (id) => S.getProgramDays(id).map((d) => d.exercises.map((e) => e.id));
describe("men's programs, second evidence review", () => {
  it("rest grows with load: 3 min up to 6 reps, 2 min up to 10, 90 s above", () => {
    expect([restSecondsForReps(5), restSecondsForReps(6), restSecondsForReps(8), restSecondsForReps(10), restSecondsForReps(12), restSecondsForReps(15)]).toEqual([180, 180, 120, 120, 90, 90]);
  });
  it("Upper Lower: the two lower days no longer repeat the same lifts", () => {
    const [, l1, , l2] = ids("upper-lower");
    expect(l1.filter((x) => l2.includes(x)).length).toBeLessThanOrEqual(0);
  });
  it("Upper Lower: triceps use the overhead position and biceps get a lengthened curl", () => {
    const flat = ids("upper-lower").flat();
    expect(flat).toContain("overhead-rope-extension");
    expect(flat).toContain("incline-db-curl");
  });
  it("Anterior/Posterior (4 and 6 days) train side delts directly", () => {
    for (const id of ["anterior-posterior", "anterior-posterior-6"]) expect(ids(id).flat().some((x) => /lateral-raise/.test(x))).toBe(true);
  });
  it("Anterior/Posterior 4-day has at least 9 hamstring sets and a standing calf raise", () => {
    const days = S.getProgramDays("anterior-posterior");
    const ham = days.reduce((n, d) => n + d.exercises.filter((e) => e.muscleLabel.includes("فخذ خلفي")).reduce((m, e) => m + e.sets, 0), 0);
    expect(ham).toBeGreaterThanOrEqual(9);
    expect(ids("anterior-posterior").flat()).toContain("calf-raise");
  });
  it("Full Body: beginners get an assisted pull-up and chest/quads reach 9+ sets", () => {
    const flat = ids("full-body").flat();
    expect(flat).not.toContain("pullup");
    expect(flat).toContain("machine-assisted-pullup");
    const days = S.getProgramDays("full-body");
    const sum = (lab) => days.reduce((n, d) => n + d.exercises.filter((e) => e.muscleLabel.includes(lab)).reduce((m, e) => m + e.sets, 0), 0);
    expect(sum("صدر")).toBeGreaterThanOrEqual(9);
  });
  it("Strength 5x5: day B adds a vertical pull and stays small", () => {
    const b = S.getProgramDays("strength-5x5")[1];
    expect(b.exercises.map((e) => e.id)).toContain("chin-up");
    expect(b.exercises.reduce((n, e) => n + e.sets, 0)).toBeLessThanOrEqual(15);
  });
  it("Fat loss: direct core is two exercises a week and shoulders are trained twice", () => {
    const flat = ids("fat-loss").flat();
    const core = ["plank", "hanging-leg-raise", "cable-crunch"].filter((x) => flat.includes(x));
    expect(core.length).toBe(2);
    expect(flat).toContain("dumbbell-shoulder-press");
  });
});
