import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  MOBILITY_ROUTINE,
  MUSCLE_ORDER,
  REST_WINDOW_HOURS,
  daysSince,
  lastTrainedByMuscle,
  mobilityMinutes,
  mobilitySeconds,
  muscleStatus,
  recentlyTrained,
} from "../src/lib/restDay";

const page = readFileSync("src/pages/Rest/RestDay.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");
const dayPlan = readFileSync("src/pages/Exercises/DayPlan.jsx", "utf8");

const library = [
  { id: "bench", muscle: "chest" },
  { id: "row", muscle: "back" },
  { id: "squat", muscle: "legs" },
  { id: "curl", muscle: "arms" },
];

describe("rest day screen", () => {
  it("finds the last trained date for each muscle group", () => {
    const logs = {
      bench: [{ date: "2026-12-01" }, { date: "2026-12-04" }, { date: "2026-11-20" }],
      row: [{ date: "2026-11-28" }],
      squat: [{ date: "2026-12-05" }, { date: "bad-date" }],
      unknown: [{ date: "2026-12-05" }],
      curl: [{ date: "2026-12-09" }],
    };
    const out = lastTrainedByMuscle(library, logs, "2026-12-06");
    expect(out.chest).toBe("2026-12-04");
    expect(out.back).toBe("2026-11-28");
    expect(out.legs).toBe("2026-12-05");
    expect(out.arms).toBe(null); // a future date is ignored
    expect(out.core).toBe(null);
    expect(Object.keys(out)).toEqual(MUSCLE_ORDER);
  });

  it("calls a group ready after the window and not before", () => {
    expect(REST_WINDOW_HOURS).toEqual({ min: 48, max: 72 });
    expect(muscleStatus(null, "2026-12-06").state).toBe("untrained");
    expect(muscleStatus("2026-12-06", "2026-12-06").state).toBe("needs_a_day");
    expect(muscleStatus("2026-12-05", "2026-12-06").state).toBe("needs_a_day");
    expect(muscleStatus("2026-12-04", "2026-12-06").state).toBe("ready");
    expect(muscleStatus("2026-12-01", "2026-12-06")).toMatchObject({ state: "ready", days: 5, hours: 120 });
    expect(daysSince("2026-12-08", "2026-12-06")).toBe(null);
  });

  it("lists the groups that still need a day, newest first", () => {
    const logs = { bench: [{ date: "2026-12-05" }], row: [{ date: "2026-12-06" }], squat: [{ date: "2026-11-30" }] };
    const waiting = recentlyTrained(lastTrainedByMuscle(library, logs, "2026-12-06"), "2026-12-06");
    expect(waiting.map((w) => w.group)).toEqual(["back", "chest"]);
  });

  it("carries eight to ten minutes of movement", () => {
    expect(MOBILITY_ROUTINE).toHaveLength(7);
    expect(mobilitySeconds()).toBe(480);
    expect(mobilityMinutes()).toBe(8);
    expect(mobilityMinutes()).toBeGreaterThanOrEqual(8);
    expect(mobilityMinutes()).toBeLessThanOrEqual(10);
    for (const m of MOBILITY_ROUTINE) {
      expect(m.ar.length).toBeGreaterThan(2);
      expect(m.en.length).toBeGreaterThan(2);
      expect(m.seconds).toBeGreaterThanOrEqual(30);
    }
  });

  it("labels the window as a practical default, not evidence", () => {
    expect(page).toContain("افتراض عملي في التطبيق، مش رقم من دراسة");
    expect(page).toContain("مش علاج ومش إطالة قوية");
    expect(page).toContain("وقف لو حسيت بألم");
  });

  it("is an in-app screen behind the protected shell, reachable from the rest day", () => {
    const protectedAt = router.indexOf("element: <ProtectedRoute><TabShell />");
    const restAt = router.indexOf('path: "/rest"');
    expect(restAt).toBeGreaterThan(protectedAt);
    expect(dayPlan).toContain('to="/rest"');
    expect(page).toContain('backTo="/exercises"');
  });

  it("reads the log without changing it", () => {
    expect(page).toContain("Store.get()");
    expect(page).not.toMatch(/Store\.(start|finish|log|mark|save|set)[A-Za-z]*\(/);
  });
});
