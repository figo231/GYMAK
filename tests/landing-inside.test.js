import { describe, it, expect } from "vitest";
import fs from "node:fs";
import Store from "../src/lib/store/gymakStore";
import { EGYPT_FOODS } from "../src/lib/store/egyptFoods";
import { GOAL_MODES, kcalPerKg, calorieFloor } from "../src/lib/goalModes";
import { DEFAULT_GOAL, DEFAULT_GOAL_FEMALE, STEP } from "../src/lib/water/water";
import { WATER_HOURS, REMINDER_DEFAULTS } from "../src/lib/push/reminders";
import { REST_OPTIONS } from "../src/lib/rest/restTimer";

const html = fs.readFileSync("public/landing.html", "utf8");
const inside = html.slice(html.indexOf('<section class="in"'), html.indexOf('<section class="sl"'));
const countsFor = (g) => { Store.setOwnerView(false); Store.setGender(g); return { ex: Store.getExercises().length, pr: Store.getPrograms().length, cardio: Store.getExercises().filter((e) => e.muscle === "cardio").length }; };

describe("welcome page: inside-the-app section matches the code", () => {
  it("sits between the progress section and the science library, with the existing sections intact", () => {
    const iIn = html.indexOf('id="inside"'), iSci = html.indexOf('id="science"'), iFinal = html.indexOf('<section class="final"'), iBig = html.indexOf('<section class="big"');
    expect(iBig).toBeGreaterThan(0); expect(iIn).toBeGreaterThan(iBig); expect(iSci).toBeGreaterThan(iIn); expect(iFinal).toBeGreaterThan(iSci);
    expect(html).toContain('class="hero"'); expect(html).toContain('class="apk27"'); expect(html).toContain('href="#science"');
  });
  it("exercise, food, program and cardio numbers equal what the app has", () => {
    const m = countsFor("male"), f = countsFor("female");
    Store.setOwnerView(true); const all = Store.getExercises().length; Store.setOwnerView(false);
    expect(inside).toContain("<b>" + all + "</b><span>تمرين في المكتبة");
    expect(inside).toContain(m.ex + " في قسم الرجالة و" + f.ex + " في قسم الستات");
    expect(inside).toContain("<b>" + m.pr + " · " + f.pr + "</b>");
    expect(inside).toContain("<b>" + EGYPT_FOODS.length + "</b>");
    expect(inside).toContain("<b>" + Math.max(m.cardio, f.cardio) + "</b><span>تمرين كارديو");
    expect(html).toContain("<b>" + all + "</b><span>تمرين</span>");
    expect(html).toContain("<b>" + EGYPT_FOODS.length + "</b><span>أكلة وصنف مصري");
    expect(html).toContain("مكتبة فيها " + all + " تمرين");
  });
  it("calorie, protein, floor, water and reminder numbers equal the code", () => {
    expect(inside).toContain("× " + kcalPerKg("male") + " سعرة"); expect(inside).toContain("× " + kcalPerKg("female"));
    expect(inside).toContain(String(calorieFloor("male"))); expect(inside).toContain(String(calorieFloor("female")));
    const rows = { bulk: "ضخامة", cut: "تنشيف", recomp: "نحت", tone: "تشكيل", glutes: "بناء الأرداف" };
    for (const [k, label] of Object.entries(rows)) {
      const g = GOAL_MODES[k]; expect(g).toBeTruthy();
      const off = (g.kcal > 0 ? "+" : "−") + Math.abs(g.kcal);
      expect(inside).toContain("<td>" + label); expect(inside).toContain("<td>" + off + "</td><td>" + g.protein.toFixed(1) + "</td>");
    }
    expect(DEFAULT_GOAL).toBe(2500); expect(DEFAULT_GOAL_FEMALE).toBe(2000); expect(STEP).toBe(250);
    expect(WATER_HOURS.length).toBe(6); expect(WATER_HOURS[0]).toBe(10); expect(WATER_HOURS[5]).toBe(20);
    expect(REMINDER_DEFAULTS.meals.time).toBe("14:00"); expect(REMINDER_DEFAULTS.supplements.time).toBe("16:00"); expect(REMINDER_DEFAULTS.weigh.time).toBe("08:00"); expect(REMINDER_DEFAULTS.missed.time).toBe("20:30");
    expect(REST_OPTIONS).toEqual([45, 60, 90, 120, 180]);
  });
  it("uses no em dashes and the science link goes to the library", () => {
    expect(inside.includes("\u2014")).toBe(false);
    expect(inside).toContain('class="in-link" href="#science"');
  });
});
