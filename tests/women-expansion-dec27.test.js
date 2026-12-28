import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  WOMEN_EXERCISES,
  WOMEN_PROGRAMS,
  WOMEN_TEMPLATES,
  WOMEN_PROGRAMS_EN,
} from "../src/lib/content/womenContent";
import { WOMEN_PROGRAMS_DEC27, WOMEN_TEMPLATES_DEC27 } from "../src/lib/content/womenProgramsDec27";
import { WOMEN_TIPS } from "../src/lib/content/tips";
import { WOMEN_NOTES, WOMEN_NOTES_SOURCES } from "../src/lib/content/womenNotes";
import { EN_EXTRA } from "../src/lib/i18n/enExtra";
import cards from "../src/data/scienceCards.json";
import { getExerciseFrames } from "../src/lib/exerciseImages";

let S;
beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default;
  S.resetAllData();
  S.setGender("female");
});

const NEW_IDS = ["w-bulk-4", "w-bulk-glutes-5", "w-beginner-2", "w-home-dumbbell-4"];
const HOME_ONLY = ["w-beginner-2", "w-home-dumbbell-4"];
const byId = new Map(WOMEN_EXERCISES.map((e) => [e.id, e]));
const sets = (days, pred) => days.reduce((n, d) => n + d.exercises.filter(pred).reduce((m, e) => m + e.sets, 0), 0);

describe("2026-12-27 women's programs", () => {
  it("adds four programs and fills the empty goal tabs", () => {
    expect(WOMEN_PROGRAMS_DEC27).toHaveLength(4);
    expect(new Set(WOMEN_PROGRAMS.map((p) => p.id)).size).toBe(WOMEN_PROGRAMS.length);
    for (const id of NEW_IDS) expect(WOMEN_PROGRAMS.some((p) => p.id === id), id).toBe(true);
    // Before this batch the women's catalog had no bulk program and no 2-day plan.
    expect(WOMEN_PROGRAMS.some((p) => p.goal === "bulk")).toBe(true);
    expect(WOMEN_PROGRAMS.some((p) => p.daysPerWeek.startsWith("يومين"))).toBe(true);
  });

  it("every program is female-only, has chips that match its days, and has English", () => {
    for (const p of WOMEN_PROGRAMS_DEC27) {
      expect(p.only).toBe("female");
      expect(p.dayChips).toEqual(WOMEN_TEMPLATES_DEC27[p.id].map((d) => d.title));
      const en = WOMEN_PROGRAMS_EN[p.id];
      expect(en, p.id).toBeTruthy();
      expect(en.dayChips).toHaveLength(p.dayChips.length);
      expect(en.name.length).toBeGreaterThan(3);
      expect(en.desc.length).toBeGreaterThan(120);
      expect(p.desc.length).toBeGreaterThan(150);
    }
  });

  it("stays inside the per-day limits the store sets", () => {
    for (const id of NEW_IDS) {
      for (const day of WOMEN_TEMPLATES_DEC27[id]) {
        expect(day.exerciseIds.length, id).toBeLessThanOrEqual(6);
        expect(new Set(day.exerciseIds).size, `${id}:${day.title}`).toBe(day.exerciseIds.length);
        const totalSets = day.exerciseIds.reduce((n, eid) => n + day.plan[eid].sets, 0);
        expect(totalSets, `${id}:${day.title}`).toBeLessThanOrEqual(22);
        const legCount = day.exerciseIds.filter((eid) => byId.get(eid).muscle === "legs").length;
        expect(legCount, `${id}:${day.title}`).toBeLessThanOrEqual(5);
        for (const eid of day.exerciseIds) expect(byId.has(eid), `${id}:${eid}`).toBe(true);
      }
    }
  });

  it("a woman can apply each one and every day resolves with its planned sets and reps", () => {
    for (const id of NEW_IDS) {
      S.applyProgram(id);
      const days = S.getProgramDays(id);
      expect(days, id).toHaveLength(WOMEN_TEMPLATES_DEC27[id].length);
      days.forEach((d, i) => {
        expect(d.exercises).toHaveLength(WOMEN_TEMPLATES_DEC27[id][i].exerciseIds.length);
        for (const e of d.exercises) {
          const plan = WOMEN_TEMPLATES_DEC27[id][i].plan[e.id];
          expect([e.sets, e.reps]).toEqual([plan.sets, plan.reps]);
          const frames = getExerciseFrames(e.id);
          expect(frames, e.id).toHaveLength(2);
          for (const f of frames) expect(fs.existsSync(`public${f.split("?")[0]}`), f).toBe(true);
        }
      });
    }
  });

  it("men never see them and cannot activate them", () => {
    S.setGender("male");
    for (const id of NEW_IDS) {
      expect(S.getPrograms().some((p) => p.id === id)).toBe(false);
      expect(S.getProgramDays(id)).toEqual([]);
      expect(S.applyProgram(id)).toBeNull();
    }
  });

  it("the two home plans only use exercises that work at home", () => {
    for (const id of HOME_ONLY) {
      for (const day of WOMEN_TEMPLATES_DEC27[id]) {
        for (const eid of day.exerciseIds) expect(byId.get(eid).venue, `${id}:${eid}`).toBe("home");
      }
    }
  });

  it("the building plans train chest, back and legs on at least two days a week", () => {
    for (const id of ["w-bulk-4", "w-bulk-glutes-5"]) {
      const days = S.getProgramDays(id);
      for (const m of ["chest", "back", "legs"]) {
        expect(days.filter((d) => d.exercises.some((e) => e.muscle === m)).length, `${id}:${m}`).toBeGreaterThanOrEqual(2);
      }
      expect(sets(days, (e) => e.muscle === "legs")).toBeGreaterThanOrEqual(30);
    }
  });

  it("the two-day plan covers the whole body in both days", () => {
    const days = S.getProgramDays("w-beginner-2");
    for (const d of days) {
      for (const m of ["legs", "chest", "back", "core"]) {
        expect(d.exercises.some((e) => e.muscle === m), `${d.title}:${m}`).toBe(true);
      }
    }
  });

  it("no building copy promises fat loss or growth in one spot", () => {
    for (const p of WOMEN_PROGRAMS_DEC27) {
      expect(p.desc).not.toMatch(/حرق الدهون من|تنحيف البطن|تخسيس البطن/);
      expect(WOMEN_PROGRAMS_EN[p.id].desc).not.toMatch(/spot reduction|burn fat from/i);
    }
  });
});

describe("2026-12-27 women's tips and notes", () => {
  it("every women's tip has an English string", () => {
    expect(WOMEN_TIPS.length).toBeGreaterThanOrEqual(16);
    for (const t of WOMEN_TIPS) {
      expect(t.length).toBeGreaterThan(20);
      expect(EN_EXTRA[t], t).toBeTruthy();
    }
  });

  it("adds four notes, each with both languages, a real source and a science card", () => {
    const ids = new Set(cards.map((c) => c.id));
    const newNotes = ["iron", "bone", "pelvic-floor", "low-energy"];
    expect(WOMEN_NOTES.map((n) => n.id)).toEqual(expect.arrayContaining(newNotes));
    for (const id of newNotes) {
      const n = WOMEN_NOTES.find((x) => x.id === id);
      expect(n.bodyAr.length, id).toBeGreaterThan(200);
      expect(n.bodyEn.length, id).toBeGreaterThan(200);
      expect(n.source.url).toMatch(/^https:\/\//);
      expect(ids.has(n.cardId), n.cardId).toBe(true);
    }
    for (const key of ["iron", "bone", "pelvicFloor", "lowEnergy"]) {
      expect(WOMEN_NOTES_SOURCES[key].url).toMatch(/^https:\/\//);
    }
  });

  it("the new cards carry a summary, a use and a caveat", () => {
    for (const id of ["sim-2019-iron", "brooke-wavell-2022-bone", "dumoulin-2018-pelvic-floor", "mountjoy-2023-reds"]) {
      const c = cards.find((x) => x.id === id);
      expect(c, id).toBeTruthy();
      expect(c.summary.length).toBeGreaterThan(120);
      expect(c.used.length).toBeGreaterThan(10);
      expect(c.note.length).toBeGreaterThan(40);
      expect(c.url).toMatch(/^https:\/\//);
      const landing = JSON.parse(fs.readFileSync("public/landing/science-data.json", "utf8"));
      expect(landing.some((x) => x.id === id), `landing:${id}`).toBe(true);
    }
  });
});
