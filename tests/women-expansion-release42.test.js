import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { WOMEN_EXERCISES, WOMEN_PROGRAMS, WOMEN_TEMPLATES, WOMEN_EXERCISES_EN, WOMEN_PROGRAMS_EN } from "../src/lib/content/womenContent";
import { WOMEN_EXPANSION_42, WOMEN_EXPANSION_42_EN, WOMEN_EXPANSION_42_GUIDES } from "../src/lib/content/womenExpansion42";
import { WOMEN_PROGRAMS_42, WOMEN_TEMPLATES_42 } from "../src/lib/content/womenPrograms42";
import { getExerciseFrames } from "../src/lib/exerciseImages";
let S;
beforeEach(async () => { localStorage.clear(); vi.resetModules(); S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); S.setGender("female"); });
const sets = (days, pred) => days.reduce((n, d) => n + d.exercises.filter(pred).reduce((m, e) => m + e.sets, 0), 0);
describe("release 42 women's content", () => {
  it("adds 18 distinct women-only exercises, all tagged female with Arabic, English and a guide", () => {
    expect(WOMEN_EXPANSION_42).toHaveLength(18);
    expect(new Set(WOMEN_EXPANSION_42.map((e) => e.id)).size).toBe(18);
    expect(new Set(WOMEN_EXERCISES.map((e) => e.id)).size).toBe(WOMEN_EXERCISES.length);
    for (const e of WOMEN_EXPANSION_42) {
      expect(e.only).toBe("female");
      expect(e.instructions.length).toBeGreaterThanOrEqual(4);
      expect(WOMEN_EXPANSION_42_EN[e.id].i).toHaveLength(e.instructions.length);
      const g = WOMEN_EXPANSION_42_GUIDES[e.id];
      expect(g.source).toMatch(/^https:\/\/www\.acefitness\.org\//);
      expect(g.ar.steps.length).toBeGreaterThanOrEqual(4);
      expect(g.en.mistakes.length).toBeGreaterThanOrEqual(3);
    }
  });
  it("every new exercise has two real bundled image frames", () => {
    for (const e of WOMEN_EXPANSION_42) {
      const frames = getExerciseFrames(e.id);
      expect(frames, e.id).toHaveLength(2);
      for (const p of frames) { const f = `public${p.split("?")[0]}`; expect(fs.existsSync(f), f).toBe(true); expect(fs.statSync(f).size).toBeGreaterThan(8000); }
    }
  });
  it("covers every muscle group", () => {
    const muscles = new Set(WOMEN_EXERCISES.map((e) => e.muscle));
    for (const m of ["chest", "back", "shoulders", "arms", "legs", "core", "cardio"]) expect(muscles.has(m), m).toBe(true);
    for (const m of ["chest", "back", "shoulders", "arms", "legs", "core"]) expect(WOMEN_EXERCISES.filter((e) => e.muscle === m).length, m).toBeGreaterThanOrEqual(5);
  });
  it("7 new programs resolve every exercise and have English", () => {
    expect(WOMEN_PROGRAMS_42).toHaveLength(7);
    const all = new Set(S.getExercises().map((e) => e.id));
    for (const p of WOMEN_PROGRAMS_42) {
      expect(WOMEN_PROGRAMS.some((x) => x.id === p.id)).toBe(true);
      expect(p.dayChips).toEqual(WOMEN_TEMPLATES[p.id].map((d) => d.title));
      expect(WOMEN_PROGRAMS_EN[p.id].dayChips).toHaveLength(p.dayChips.length);
      S.applyProgram(p.id);
      const days = S.getProgramDays(p.id);
      expect(days).toHaveLength(WOMEN_TEMPLATES_42[p.id].length);
      days.forEach((d, i) => { expect(d.exercises).toHaveLength(WOMEN_TEMPLATES_42[p.id][i].exerciseIds.length); d.exercises.forEach((e) => expect(all.has(e.id), `${p.id}:${e.id}`).toBe(true)); });
    }
  });
  it("new programs stay inside the per-day limits and honour their planned sets and reps", () => {
    for (const p of WOMEN_PROGRAMS_42) for (const [i, d] of S.getProgramDays(p.id).entries()) {
      expect(d.exercises.length).toBeLessThanOrEqual(6);
      expect(d.exercises.reduce((n, e) => n + e.sets, 0)).toBeLessThanOrEqual(22);
      expect(d.exercises.filter((e) => e.muscle === "legs").length).toBeLessThanOrEqual(5);
      expect(new Set(d.exercises.map((e) => e.id)).size).toBe(d.exercises.length);
      for (const e of d.exercises) { const plan = WOMEN_TEMPLATES_42[p.id][i].plan[e.id]; expect([e.sets, e.reps]).toEqual([plan.sets, plan.reps]); }
    }
  });
  it("men never see the new exercises or programs", () => {
    for (const g of ["male", null]) {
      S.setGender(g);
      const ids = new Set(S.getExercises().map((e) => e.id));
      WOMEN_EXPANSION_42.forEach((e) => expect(ids.has(e.id)).toBe(false));
      WOMEN_PROGRAMS_42.forEach((p) => expect(S.getPrograms().some((x) => x.id === p.id)).toBe(false));
    }
  });
});
describe("release 42 programs follow the evidence behind them", () => {
  it("upper/lower trains every major muscle on two days a week and gives hamstrings 12 sets", () => {
    const days = S.getProgramDays("w-upper-lower-4");
    for (const m of ["chest", "back", "legs"]) expect(days.filter((d) => d.exercises.some((e) => e.muscle === m)).length, m).toBeGreaterThanOrEqual(2);
    expect(sets(days, (e) => e.muscleLabel === "فخذ خلفي")).toBeGreaterThanOrEqual(12);
    expect(sets(days, (e) => e.muscle === "back")).toBeGreaterThanOrEqual(14);
  });
  it("strength program uses low reps (5-6) on its main lifts and heavy compounds first", () => {
    const days = S.getProgramDays("w-strength-3");
    for (const d of days) { expect(d.exercises[0].reps).toBeLessThanOrEqual(6); expect(d.exercises.at(-1).muscle).toBe("core"); }
    expect(days[0].exercises.map((e) => e.id).slice(0, 3)).toEqual(["w-barbell-squat", "w-barbell-bench-press", "w-barbell-row"]);
  });
  it("fat loss keeps core under a quarter of its sets, trains each muscle often and offers walking", () => {
    const days = S.getProgramDays("w-fat-loss-4");
    const all = sets(days, () => true);
    expect(sets(days, (e) => e.muscle === "core") / all).toBeLessThan(0.25);
    expect(days.some((d) => d.exercises.some((e) => e.muscle === "cardio"))).toBe(true);
    expect(days.filter((d) => d.exercises.some((e) => e.muscle === "chest" || e.muscle === "shoulders")).length).toBeGreaterThanOrEqual(3);
  });
  it("upper-focus program hits chest and back on at least two days", () => {
    const days = S.getProgramDays("w-upper-focus-3");
    for (const m of ["chest", "back", "shoulders"]) expect(days.filter((d) => d.exercises.some((e) => e.muscle === m)).length, m).toBeGreaterThanOrEqual(2);
    expect(days.every((d) => d.exercises.every((e) => e.muscle !== "legs"))).toBe(true);
  });
});
describe("release 43 regional view", () => {
  it("regional programs never promise fat loss from one area", async () => {
    const { WOMEN_PROGRAMS_42 } = await import("../src/lib/content/womenPrograms42");
    const { WOMEN_PROGRAMS_42_EN } = await import("../src/lib/content/womenPrograms42");
    for (const p of WOMEN_PROGRAMS_42.filter((x) => x.id.startsWith("w-region-"))) {
      expect(p.desc).toMatch(/قوّي وشكّل/);
      expect(p.desc).toMatch(/مش في مكان واحد|مش بتحرق|بتنزل من الجسم كله/);
      expect(WOMEN_PROGRAMS_42_EN[p.id].desc).toMatch(/not in one spot|do not burn|not burn|whole body/i);
      expect(p.desc).not.toMatch(/تنحيف|تخسيس البطن|حرق دهون البطن بسرعة/);
    }
  });
  it("glutes view matches glute work and the region note says whole-body fat loss", async () => {
    const { isGluteExercise, REGION_NOTE } = await import("../src/lib/content/womenRegions43");
    const glutes = S.getExercises().filter(isGluteExercise);
    expect(glutes.length).toBeGreaterThanOrEqual(8);
    expect(glutes.every((e) => e.muscle === "legs")).toBe(true);
    expect(REGION_NOTE.ar).toMatch(/الجسم كله/);
    expect(REGION_NOTE.en).toMatch(/whole body/);
  });
});
