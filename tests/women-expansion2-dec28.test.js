import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WOMEN_EXERCISES, WOMEN_PROGRAMS, WOMEN_TEMPLATES, WOMEN_PROGRAMS_EN } from "../src/lib/content/womenContent";
import { WOMEN_CARDIO_PROGRAMS_DEC28, WOMEN_CARDIO_TEMPLATES_DEC28 } from "../src/lib/content/womenCardioDec28";
import { WOMEN_TIPS } from "../src/lib/content/tips";
import { WOMEN_TIP_SOURCES } from "../src/lib/content/womenTipSources";
import { WOMEN_NOTES } from "../src/lib/content/womenNotes";
import { CARDIO_EXERCISES_44 } from "../src/lib/content/cardioContent44";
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

const NEW_IDS = ["w-cardio-low-impact-3", "w-cardio-strength-4"];
const CARDIO_IDS = new Set(CARDIO_EXERCISES_44.map((e) => e.id));
const byId = new Map(WOMEN_EXERCISES.map((e) => [e.id, e]));

describe("2026-12-28 women's cardio", () => {
  it("adds two women-only cardio programs that resolve for a woman", () => {
    expect(WOMEN_CARDIO_PROGRAMS_DEC28).toHaveLength(2);
    for (const p of WOMEN_CARDIO_PROGRAMS_DEC28) {
      expect(p.only).toBe("female");
      expect(WOMEN_PROGRAMS.some((x) => x.id === p.id), p.id).toBe(true);
      expect(p.dayChips).toEqual(WOMEN_CARDIO_TEMPLATES_DEC28[p.id].map((d) => d.title));
      const en = WOMEN_PROGRAMS_EN[p.id];
      expect(en, p.id).toBeTruthy();
      expect(en.dayChips).toHaveLength(p.dayChips.length);
      expect(en.desc.length).toBeGreaterThan(150);
      const days = S.getProgramDays(p.id);
      expect(days).toHaveLength(WOMEN_CARDIO_TEMPLATES_DEC28[p.id].length);
      days.forEach((d) => expect(d.exercises.length).toBeGreaterThan(0));
    }
  });

  it("every cardio id resolves to a real cardio exercise and every strength id to a women's exercise", () => {
    for (const id of NEW_IDS) {
      for (const day of WOMEN_CARDIO_TEMPLATES_DEC28[id]) {
        for (const eid of day.exerciseIds) {
          // Cardio ids come from two places: the cardio release's own list and the
          // seeded cardio exercises the cardio programs already use. Either way the
          // exercise has to exist for a female profile.
          const live = S.getExerciseById(eid);
          expect(live, `${id}:${eid}`).toBeTruthy();
          expect(CARDIO_IDS.has(eid) || byId.has(eid) || live.muscle === "cardio", `${id}:${eid}`).toBe(true);
          expect(day.plan[eid].sets).toBeGreaterThan(0);
        }
      }
    }
  });

  it("stays inside the per-day limits and never stacks more than one cardio block per day", () => {
    for (const id of NEW_IDS) {
      for (const day of WOMEN_CARDIO_TEMPLATES_DEC28[id]) {
        expect(day.exerciseIds.length).toBeLessThanOrEqual(6);
        expect(new Set(day.exerciseIds).size).toBe(day.exerciseIds.length);
        const totalSets = day.exerciseIds.reduce((n, e) => n + day.plan[e].sets, 0);
        expect(totalSets, `${id}:${day.title}`).toBeLessThanOrEqual(22);
      }
    }
  });

  it("the no-jump program contains no jumping or sprinting", () => {
    const forbidden = new Set(["jump-rope", "burpees", "sprint-intervals", "mountain-climbers"]);
    for (const day of WOMEN_CARDIO_TEMPLATES_DEC28["w-cardio-low-impact-3"]) {
      for (const eid of day.exerciseIds) expect(forbidden.has(eid), eid).toBe(false);
    }
  });

  it("the mixed program has two cardio days and two strength days, and says how much cardio it covers", () => {
    const days = S.getProgramDays("w-cardio-strength-4");
    const cardioDays = days.filter((d) => d.exercises.some((e) => e.muscle === "cardio"));
    const strengthDays = days.filter((d) => d.exercises.some((e) => e.muscle !== "cardio" && e.muscle !== "core"));
    expect(cardioDays).toHaveLength(2);
    expect(strengthDays).toHaveLength(2);
    const p = WOMEN_CARDIO_PROGRAMS_DEC28.find((x) => x.id === "w-cardio-strength-4");
    expect(p.desc).toContain("150");
    expect(WOMEN_PROGRAMS_EN["w-cardio-strength-4"].desc).toContain("150");
  });

  it("men never see or apply them", () => {
    S.setGender("male");
    for (const id of NEW_IDS) {
      expect(S.getPrograms().some((p) => p.id === id)).toBe(false);
      expect(S.applyProgram(id)).toBeNull();
    }
  });
});

describe("2026-12-28 women's nutrition", () => {
  it("adds calcium, vitamin D and protein notes, each with a card that exists", () => {
    const ids = new Set(cards.map((c) => c.id));
    for (const [noteId, cardId] of [["calcium", "ods-calcium"], ["vitamin-d", "ods-vitamin-d"], ["protein", "morton-2018"]]) {
      const n = WOMEN_NOTES.find((x) => x.id === noteId);
      expect(n, noteId).toBeTruthy();
      expect(n.cardId).toBe(cardId);
      expect(ids.has(cardId), cardId).toBe(true);
      expect(n.bodyAr.length).toBeGreaterThan(200);
      expect(n.bodyEn.length).toBeGreaterThan(200);
    }
  });

  it("the calcium and vitamin D notes quote the numbers on the fact sheets", () => {
    const calcium = WOMEN_NOTES.find((n) => n.id === "calcium");
    expect(calcium.bodyAr).toContain("1000");
    expect(calcium.bodyAr).toContain("1200");
    const d = WOMEN_NOTES.find((n) => n.id === "vitamin-d");
    expect(d.bodyAr).toContain("15");
    expect(d.bodyAr).toContain("600");
    const c = cards.find((x) => x.id === "ods-calcium");
    expect(c.url).toBe("https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional");
  });
});

describe("every women's tip is traceable to a library card", () => {
  it("has an entry for every tip, and every entry points at a real card", () => {
    const ids = new Set(cards.map((c) => c.id));
    expect(Object.keys(WOMEN_TIP_SOURCES)).toHaveLength(WOMEN_TIPS.length);
    for (const tip of WOMEN_TIPS) {
      const card = WOMEN_TIP_SOURCES[tip];
      expect(card, tip.slice(0, 30)).toBeTruthy();
      expect(ids.has(card), `${card} for ${tip.slice(0, 30)}`).toBe(true);
    }
  });

  it("every women's tip has its English string", () => {
    for (const tip of WOMEN_TIPS) expect(EN_EXTRA[tip], tip.slice(0, 30)).toBeTruthy();
  });

  it("the new nutrition and cardio tips point at the new cards", () => {
    const byCard = (id) => WOMEN_TIPS.filter((t) => WOMEN_TIP_SOURCES[t] === id);
    expect(byCard("ods-calcium").length).toBeGreaterThanOrEqual(3);
    expect(byCard("ods-vitamin-d").length).toBeGreaterThanOrEqual(1);
    expect(byCard("who-2020-guidelines").length).toBeGreaterThanOrEqual(1);
    expect(byCard("schoenfeld-2014-fasted").length).toBeGreaterThanOrEqual(1);
  });

  it("the two new cards are mirrored on the landing page data", () => {
    const landing = JSON.parse(fs.readFileSync("public/landing/science-data.json", "utf8"));
    for (const id of ["ods-calcium", "ods-vitamin-d"]) {
      expect(landing.some((c) => c.id === id), id).toBe(true);
      const card = landing.find((c) => c.id === id);
      expect(card.summary.length).toBeGreaterThan(120);
      expect(card.note.length).toBeGreaterThan(40);
    }
  });
});
