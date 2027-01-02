import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WOMEN_EXERCISES, WOMEN_PROGRAMS, WOMEN_TEMPLATES, WOMEN_PROGRAMS_EN } from "../src/lib/content/womenContent";
import { WOMEN_PROGRAMS_DEC29, WOMEN_TEMPLATES_DEC29 } from "../src/lib/content/womenProgramsDec29";
import { WOMEN_NOTES } from "../src/lib/content/womenNotes";
import { WOMEN_TIPS } from "../src/lib/content/tips";
import { WOMEN_TIP_SOURCES } from "../src/lib/content/womenTipSources";
import { EN_EXTRA } from "../src/lib/i18n/enExtra";
import cards from "../src/data/scienceCards.json";

let S;
beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default;
  S.resetAllData();
  S.setGender("female");
});

const NEW_IDS = ["w-upper-lower-3", "w-gym-2", "w-return-2", "w-core-3"];
const byId = new Map(WOMEN_EXERCISES.map((e) => [e.id, e]));
const cardIds = new Set(cards.map((c) => c.id));

describe("2026-12-29 women's programs", () => {
  it("adds four programs on top of the existing ones, all female-only with English", () => {
    expect(WOMEN_PROGRAMS_DEC29).toHaveLength(4);
    expect(new Set(WOMEN_PROGRAMS.map((p) => p.id)).size).toBe(WOMEN_PROGRAMS.length);
    for (const p of WOMEN_PROGRAMS_DEC29) {
      expect(p.only).toBe("female");
      expect(WOMEN_PROGRAMS.some((x) => x.id === p.id), p.id).toBe(true);
      expect(p.dayChips).toEqual(WOMEN_TEMPLATES_DEC29[p.id].map((d) => d.title));
      const en = WOMEN_PROGRAMS_EN[p.id];
      expect(en, p.id).toBeTruthy();
      expect(en.dayChips).toHaveLength(p.dayChips.length);
      expect(en.desc.length).toBeGreaterThan(140);
    }
  });

  it("every day stays inside the store's limits and every exercise already exists", () => {
    for (const id of NEW_IDS) {
      for (const day of WOMEN_TEMPLATES_DEC29[id]) {
        expect(day.exerciseIds.length, `${id}:${day.title}`).toBeLessThanOrEqual(6);
        expect(new Set(day.exerciseIds).size).toBe(day.exerciseIds.length);
        const totalSets = day.exerciseIds.reduce((n, e) => n + day.plan[e].sets, 0);
        expect(totalSets, `${id}:${day.title}`).toBeLessThanOrEqual(22);
        for (const eid of day.exerciseIds) {
          expect(byId.has(eid), `${id}:${eid}`).toBe(true);
          expect(S.getExerciseById(eid), `${id}:${eid}`).toBeTruthy();
        }
      }
    }
  });

  it("a woman can apply each one and gets its planned sets and reps", () => {
    for (const id of NEW_IDS) {
      S.applyProgram(id);
      const days = S.getProgramDays(id);
      expect(days).toHaveLength(WOMEN_TEMPLATES_DEC29[id].length);
      days.forEach((d, i) => {
        expect(d.exercises).toHaveLength(WOMEN_TEMPLATES_DEC29[id][i].exerciseIds.length);
        for (const e of d.exercises) {
          const plan = WOMEN_TEMPLATES_DEC29[id][i].plan[e.id];
          expect([e.sets, e.reps]).toEqual([plan.sets, plan.reps]);
        }
      });
    }
  });

  it("men never see or apply them", () => {
    S.setGender("male");
    for (const id of NEW_IDS) {
      expect(S.getPrograms().some((p) => p.id === id)).toBe(false);
      expect(S.applyProgram(id)).toBeNull();
    }
  });

  it("the 3-day plan trains every muscle twice and the core plan stays an add-on", () => {
    const days = S.getProgramDays("w-upper-lower-3");
    for (const m of ["chest", "back", "legs", "shoulders"]) {
      expect(days.filter((d) => d.exercises.some((e) => e.muscle === m)).length, m).toBeGreaterThanOrEqual(2);
    }
    const core = S.getProgramDays("w-core-3");
    const coreSets = core.reduce((n, d) => n + d.exercises.reduce((m, e) => m + e.sets, 0), 0);
    expect(coreSets).toBeLessThanOrEqual(40);
    const p = WOMEN_PROGRAMS_DEC29.find((x) => x.id === "w-core-3");
    expect(p.desc).toContain("مش بدله");
    expect(WOMEN_PROGRAMS_EN["w-core-3"].desc).toContain("not instead of it");
  });

  it("the return-after-a-break plan is deliberately low volume", () => {
    for (const day of WOMEN_TEMPLATES_DEC29["w-return-2"]) {
      const sets = day.exerciseIds.reduce((n, e) => n + day.plan[e].sets, 0);
      expect(sets).toBeLessThanOrEqual(10);
      for (const e of day.exerciseIds) expect(day.plan[e].sets).toBe(2);
    }
  });

  it("no program promises fat loss from one area", () => {
    for (const p of WOMEN_PROGRAMS_DEC29) {
      expect(p.desc).not.toMatch(/حرق الدهون من|تخسيس البطن|تنحيف/);
      expect(WOMEN_PROGRAMS_EN[p.id].desc).not.toMatch(/spot reduction|burn fat from/i);
    }
  });
});

describe("2026-12-29 women's nutrition notes", () => {
  it("adds water, caffeine and eating-around-training notes with real cards", () => {
    for (const [noteId, cardId] of [
      ["water", "efsa-water-2010"],
      ["caffeine", "issn-caffeine-2021"],
      ["around-training", "schoenfeld-2014-fasted"],
    ]) {
      const n = WOMEN_NOTES.find((x) => x.id === noteId);
      expect(n, noteId).toBeTruthy();
      expect(n.cardId).toBe(cardId);
      expect(cardIds.has(cardId), cardId).toBe(true);
      expect(n.bodyAr.length).toBeGreaterThan(200);
      expect(n.bodyEn.length).toBeGreaterThan(200);
      expect(n.source.url).toMatch(/^https:\/\//);
    }
  });

  it("quotes the numbers the library cards carry, and nothing else", () => {
    const water = WOMEN_NOTES.find((n) => n.id === "water");
    expect(water.bodyAr).toContain("2 لتر");
    const caffeine = WOMEN_NOTES.find((n) => n.id === "caffeine");
    expect(caffeine.bodyAr).toContain("3 و6 مجم");
    // the note must not invent a daily caffeine ceiling the position stand does not state here
    expect(caffeine.bodyAr).not.toContain("400");
    const eating = WOMEN_NOTES.find((n) => n.id === "around-training");
    expect(eating.bodyAr).toContain("1.6");
  });
});

describe("tips stay traceable", () => {
  it("every women's tip has a card and an English string", () => {
    expect(Object.keys(WOMEN_TIP_SOURCES)).toHaveLength(WOMEN_TIPS.length);
    for (const tip of WOMEN_TIPS) {
      expect(cardIds.has(WOMEN_TIP_SOURCES[tip]), `${WOMEN_TIP_SOURCES[tip]}`).toBe(true);
      expect(EN_EXTRA[tip], tip.slice(0, 30)).toBeTruthy();
    }
  });

  it("the four new tips point at their own cards", () => {
    const byCard = (id) => WOMEN_TIPS.filter((t) => WOMEN_TIP_SOURCES[t] === id);
    expect(byCard("efsa-water-2010").length).toBe(1);
    expect(byCard("issn-caffeine-2021").length).toBe(1);
    expect(byCard("watson-2015-sleep").length).toBe(1);
    expect(byCard("murphy-2022").length).toBe(1);
  });

  it("the landing page program count matches the catalog", () => {
    const html = fs.readFileSync("public/landing.html", "utf8");
    S.setGender("female");
    const women = S.getPrograms().length;
    expect(html).toContain("<b>11 · " + women + "</b>");
  });
});
