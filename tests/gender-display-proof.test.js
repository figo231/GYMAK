import { beforeEach, describe, expect, it, vi } from "vitest";
let S;
beforeEach(async () => {
  localStorage.clear(); vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default; S.resetAllData(); S.setOwnerView(false);
});
const MODES = ["cut", "recomp", "bulk", "glutes", "tone", "maintain", null];
const idsOf = (l) => l.map((x) => x.id);

describe("gender display: every program, every viewer", () => {
  it("male: sees every non-women program, none of the women's, and every program resolves to real days", () => {
    S.setGender("male");
    const all = S.getAllPrograms();
    const seen = idsOf(S.getPrograms());
    expect(seen).toEqual(idsOf(all.filter((p) => p.only !== "female")));
    for (const p of S.getPrograms()) {
      const days = S.getProgramDays(p.id);
      expect(days.length).toBeGreaterThan(0);
      for (const d of days) for (const e of d.exercises) expect(e.only).not.toBe("female");
    }
  });
  it("female: sees exactly the women's programs, each resolving to days she can also see in the exercise list", () => {
    S.setGender("female");
    const all = S.getAllPrograms();
    expect(idsOf(S.getPrograms())).toEqual(idsOf(all.filter((p) => p.only === "female" || p.only === "both")));
    const visible = new Set(idsOf(S.getExercises()));
    for (const p of S.getPrograms()) {
      const days = S.getProgramDays(p.id);
      expect(days.length).toBeGreaterThan(0);
      for (const d of days) for (const e of d.exercises) expect(visible.has(e.id)).toBe(true);
    }
  });
  it("owner (admin): sees every program and every exercise, whatever his own profile gender", () => {
    for (const g of ["male", "female", null]) {
      if (g) S.setGender(g);
      S.setOwnerView(true);
      expect(idsOf(S.getPrograms()).sort()).toEqual(idsOf(S.getAllPrograms()).sort());
      for (const p of S.getPrograms()) expect(S.getProgramDays(p.id).length).toBeGreaterThan(0);
      const seed = S.getExercises();
      expect(seed.some((e) => e.only === "female")).toBe(true);
      expect(seed.some((e) => e.only !== "female")).toBe(true);
      S.setOwnerView(false);
    }
  });
  it("the owner sees at least as many exercises as a male and as a female user", () => {
    S.setGender("male"); const m = idsOf(S.getExercises());
    S.setGender("female"); const f = idsOf(S.getExercises());
    S.setOwnerView(true); const o = new Set(idsOf(S.getExercises()));
    for (const i of [...m, ...f]) expect(o.has(i)).toBe(true);
  });
  it("a recommended program is always one the user can actually see", () => {
    for (const g of ["male", "female"]) for (const mode of MODES) {
      localStorage.clear();
      S.setGender(g);
      if (mode) { try { S.setGoalMode(mode); } catch { /* mode not allowed for this gender */ } }
      const rec = S.getRecommendedProgramId();
      if (rec) expect(idsOf(S.getPrograms())).toContain(rec);
    }
  });
});
