import { describe, it, expect } from "vitest";
import { nextWeeklyReportAt, weeklyReportNotification, WEEKLY_REPORT_ID } from "../src/lib/push/weeklyReport";
import { buildWeekly } from "../src/lib/stats/weekly";

const d = (y, m, day, h = 12, mi = 0) => new Date(y, m - 1, day, h, mi, 0, 0);

describe("Friday report reminder", () => {
  it("lands on the coming Friday at 20:00", () => {
    // 2026-12-03 is a Thursday, 2026-12-04 a Friday.
    expect(nextWeeklyReportAt(d(2026, 12, 3), "20:00")).toEqual(d(2026, 12, 4, 20, 0));
    expect(nextWeeklyReportAt(d(2026, 12, 4, 19, 0), "20:00")).toEqual(d(2026, 12, 4, 20, 0));
  });

  it("waits a full week once Friday evening has gone", () => {
    expect(nextWeeklyReportAt(d(2026, 12, 4, 21, 0), "20:00")).toEqual(d(2026, 12, 11, 20, 0));
    expect(nextWeeklyReportAt(d(2026, 12, 5), "20:00")).toEqual(d(2026, 12, 11, 20, 0));
  });

  it("keeps the chosen time and falls back to 20:00 on junk", () => {
    expect(nextWeeklyReportAt(d(2026, 12, 3), "18:30")).toEqual(d(2026, 12, 4, 18, 30));
    expect(nextWeeklyReportAt(d(2026, 12, 3), "99:99")).toEqual(d(2026, 12, 4, 20, 0));
  });

  it("carries the week's numbers in the notification", () => {
    const week = { empty: false, days: 4, sets: 52, kcal: 12400 };
    const ar = weeklyReportNotification({ week, now: d(2026, 12, 3) });
    expect(ar.id).toBe(WEEKLY_REPORT_ID);
    expect(ar.weekday).toBe(6); // 1 = Sunday
    expect(ar.hour).toBe(20);
    expect(ar.body).toContain("4");
    expect(ar.body).toContain("52");
    expect(ar.body).toContain("12400");
    const en = weeklyReportNotification({ week, lang: "en", now: d(2026, 12, 3) });
    expect(en.title).toContain("GYMAK");
    expect(en.body).toContain("4 workouts");
  });

  it("nudges instead of reporting an empty week", () => {
    const n = weeklyReportNotification({ week: { empty: true, days: 0, sets: 0, kcal: 0 }, now: d(2026, 12, 3) });
    expect(n.body).toContain("أسبوع جديد");
    expect(n.body).not.toContain("0 ");
  });
});

describe("weekly calories", () => {
  it("compares this week's calories with the week before", () => {
    const store = {
      getWorkoutDaysInRange: (n) => (n === 7 ? 4 : 7),
      getSetsInRange: (n) => (n === 7 ? 52 : 80),
      getTonnage: (n) => (n === 7 ? 9000 : 15000),
      getRecentPRs: () => [],
      getWeightDiffOverDays: () => -0.4,
      getNutritionAdherentDays: () => 5,
      getPeakWeight: () => 80,
      getStreak: () => 3,
      getKcalInRange: (n) => (n === 7 ? 12000 : 24000),
    };
    const w = buildWeekly(store, []);
    expect(w.kcal).toBe(12000);
    expect(w.kcalAvg).toBe(1714);
    expect(w.kcalDelta).toBe(0); // same as the week before
    const quieter = buildWeekly({ ...store, getKcalInRange: (n) => (n === 7 ? 9000 : 20000) }, []);
    expect(quieter.kcalDelta).toBe(-18);
  });

  it("still builds when the store has no calorie reader", () => {
    const store = { getWorkoutDaysInRange: () => 2, getSetsInRange: () => 10, getTonnage: () => 100, getRecentPRs: () => [], getWeightDiffOverDays: () => null, getStreak: () => 1 };
    const w = buildWeekly(store, []);
    expect(w.kcal).toBe(null);
    expect(w.kcalDelta).toBe(null);
  });
});
