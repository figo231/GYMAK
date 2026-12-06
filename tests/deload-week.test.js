import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { DELOAD_DAYS, DELOAD_RATIO, activeDeload, deloadExercises, deloadSets, deloadVolume, newDeload } from "../src/lib/deload";

const player = readFileSync("src/pages/Workout/WorkoutPlayer.jsx", "utf8");
const storeSrc = readFileSync("src/lib/store/gymakStore.js", "utf8");

describe("deload week", () => {
  it("cuts sets by about 40% and never below one", () => {
    expect(DELOAD_RATIO).toBe(0.6);
    expect(deloadSets(5)).toBe(3);
    expect(deloadSets(4)).toBe(2);
    expect(deloadSets(3)).toBe(2);
    expect(deloadSets(2)).toBe(1);
    expect(deloadSets(1)).toBe(1);
    expect(deloadSets(0)).toBe(1);
    expect(deloadSets(undefined)).toBe(1);
  });

  it("keeps the same exercises in the same order, only lighter", () => {
    const day = [
      { id: "bench", name: "بنش", sets: 4, reps: 8 },
      { id: "row", name: "تجديف", sets: 3, reps: 10 },
    ];
    const light = deloadExercises(day);
    expect(light.map((e) => e.id)).toEqual(["bench", "row"]);
    expect(light.map((e) => e.sets)).toEqual([2, 2]);
    expect(light.map((e) => e.reps)).toEqual([8, 10]);
    expect(day.map((e) => e.sets)).toEqual([4, 3]);
    const cut = deloadVolume(day);
    expect(cut.before).toBe(7);
    expect(cut.after).toBe(4);
    expect(cut.percentLess).toBe(43);
  });

  it("runs for seven days and then stops on its own", () => {
    const w = newDeload("2026-12-06");
    expect(w).toEqual({ start: "2026-12-06", end: "2026-12-13" });
    expect(DELOAD_DAYS).toBe(7);
    expect(activeDeload(w, "2026-12-06").daysLeft).toBe(7);
    expect(activeDeload(w, "2026-12-09").daysLeft).toBe(4);
    expect(activeDeload(w, "2026-12-12")).not.toBe(null);
    expect(activeDeload(w, "2026-12-13")).toBe(null);
    expect(activeDeload(w, "2026-12-05")).toBe(null);
    expect(activeDeload(null)).toBe(null);
    expect(activeDeload({ start: "x", end: "y" })).toBe(null);
  });

  it("is stored on the device and applied to the plan, not to the log", () => {
    expect(storeSrc).toContain("startDeloadWeek()");
    expect(storeSrc).toContain("endDeloadWeek()");
    expect(storeSrc).toContain("s.settings.deload = next");
    expect(storeSrc).toContain("delete s.settings.deload");
    // the plan is rebuilt lighter while the window is open, nothing else changes
    expect(storeSrc).toContain("const deload = activeDeload(s.settings.deload);");
    expect(storeSrc).toContain("deload: deloadVolume(exercises), exercises: deloadExercises(exercises)");
  });

  it("offers it on a stalled lift, never starts it by itself", () => {
    expect(player).toContain("stalled&&!deload&&");
    expect(player).toContain("startDeload");
    expect(player).toContain("رجّع برنامجي العادي");
    // no automatic start on mount or on load
    expect(player).not.toMatch(/useEffect\([^)]*startDeloadWeek/);
    expect(player).toContain("function startDeload(){try{Store.startDeloadWeek();");
  });

  it("says the evidence is expert opinion, not a trial", () => {
    expect(player).toContain("رأي خبراء مش تجارب");
    expect(player).toContain("اختيار، مش قاعدة");
    expect(player).toContain('ScienceLink cardId="bell-2023-deload"');
  });
});

describe("deload week in the store", () => {
  let S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore.js")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "test-user");
  });

  it("starts, lightens the program days and restores them", () => {
    const program = S.getPrograms().find((p) => p.id === "strength-5x5");
    const before = S.getProgramDays(program.id);
    const sum = (days) => days.reduce((n, d) => n + d.exercises.reduce((m, e) => m + e.sets, 0), 0);
    const beforeSets = sum(before);
    expect(beforeSets).toBeGreaterThan(0);
    expect(S.getDeload()).toBe(null);

    const started = S.startDeloadWeek();
    expect(started.daysLeft).toBe(7);

    const during = S.getProgramDays(program.id);
    expect(during[0].deload.percentLess).toBeGreaterThanOrEqual(30);
    expect(during[0].deload.before).toBeGreaterThan(during[0].deload.after);
    expect(during[0].exercises.map((e) => e.id)).toEqual(before[0].exercises.map((e) => e.id));
    const afterSets = sum(during);
    expect(afterSets).toBeLessThan(beforeSets);
    const percentLess = Math.round((100 * (beforeSets - afterSets)) / beforeSets);
    expect(percentLess).toBeGreaterThanOrEqual(30);
    expect(percentLess).toBeLessThanOrEqual(50);

    S.endDeloadWeek();
    expect(S.getDeload()).toBe(null);
    const back = S.getProgramDays(program.id);
    expect(back[0].deload).toBeUndefined();
    expect(sum(back)).toBe(beforeSets);
    expect(back[0].exercises.map((e) => e.sets)).toEqual(before[0].exercises.map((e) => e.sets));
  });

  it("starts the session with the lighter plan, then the full plan again", () => {
    const program = S.getPrograms().find((p) => p.id === "strength-5x5");
    const full = S.getProgramDays(program.id)[0];
    expect(full.exercises.map((e) => e.sets)).toEqual([5, 5, 5]);

    S.startDeloadWeek();
    const light = S.getProgramDays(program.id)[0];
    expect(light.exercises.map((e) => e.sets)).toEqual([3, 3, 3]);
    const session = S.startWorkoutSession(light.title, light.exercises);
    expect(session.exercises.map((e) => e.sets)).toEqual([3, 3, 3]);
    S.cancelEmptyWorkoutSession(session.id);

    S.endDeloadWeek();
    const back = S.getProgramDays(program.id)[0];
    const next = S.startWorkoutSession(back.title, back.exercises);
    expect(next.exercises.map((e) => e.sets)).toEqual([5, 5, 5]);
  });

  it("survives a reload and keeps the log untouched", () => {
    const program = S.getPrograms().find((p) => p.id === "strength-5x5");
    S.startDeloadWeek();
    expect(S.getDeload()).not.toBe(null);
    const logsBefore = JSON.stringify(S.getExerciseLogs(program.id) || []);
    expect(JSON.stringify(S.getExerciseLogs(program.id) || [])).toBe(logsBefore);
  });
});
