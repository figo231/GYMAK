import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { CARDIO_EXERCISES_44, CARDIO_EXERCISES_44_EN, CARDIO_GUIDES_44, CARDIO_PROGRAMS_44, CARDIO_PROGRAMS_44_EN, CARDIO_TEMPLATES_44 } from "../src/lib/content/cardioContent44";
import { getExerciseFrames } from "../src/lib/exerciseImages";
let S;
const boot = async (g) => { localStorage.clear(); vi.resetModules(); S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); S.setGender(g); };
describe("release 44 cardio", () => {
  it("adds 7 exercises with ar/en copy, a sourced guide and two real image frames", () => {
    expect(CARDIO_EXERCISES_44).toHaveLength(7);
    for (const e of CARDIO_EXERCISES_44) {
      expect(e.muscle).toBe("cardio");
      expect(e.only).toBeUndefined();
      expect(CARDIO_EXERCISES_44_EN[e.id].i).toHaveLength(e.instructions.length);
      const g = CARDIO_GUIDES_44[e.id];
      expect(g.source).toMatch(/^https:\/\/www\.acefitness\.org\//);
      expect(g.ar.steps.length).toBeGreaterThanOrEqual(4);
      const frames = getExerciseFrames(e.id);
      expect(frames).toHaveLength(2);
      for (const p of frames) { const f = `public${p.split("?")[0]}`; expect(fs.existsSync(f), f).toBe(true); expect(fs.statSync(f).size).toBeGreaterThan(8000); }
    }
  });
  it("three cardio programs, chips equal template day titles, all templates resolve", () => {
    expect(CARDIO_PROGRAMS_44).toHaveLength(3);
    for (const p of CARDIO_PROGRAMS_44) {
      expect(p.only).toBe("both"); expect(p.goal).toBe("cardio");
      expect(p.dayChips).toEqual(CARDIO_TEMPLATES_44[p.id].map((d) => d.title));
      expect(CARDIO_PROGRAMS_44_EN[p.id].dayChips).toHaveLength(p.dayChips.length);
      expect(p.desc).toMatch(/مكان واحد|الجسم كله/);
    }
  });
  it.each(["male", "female"])("%s sees the cardio programs and their exercises", async (g) => {
    await boot(g);
    const ids = S.getPrograms().map((p) => p.id);
    for (const p of CARDIO_PROGRAMS_44) expect(ids).toContain(p.id);
    const ex = new Set(S.getExercises().map((e) => e.id));
    for (const e of CARDIO_EXERCISES_44) expect(ex.has(e.id), e.id).toBe(true);
    for (const days of Object.values(CARDIO_TEMPLATES_44)) for (const d of days) for (const id of d.exerciseIds) expect(ex.has(id), id).toBe(true);
  });
  it("women-only programs stay hidden from men", async () => {
    await boot("male");
    expect(S.getPrograms().some((p) => p.only === "female")).toBe(false);
  });
});
