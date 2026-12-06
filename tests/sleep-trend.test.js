import { describe, it, expect } from "vitest";
import { sleepTrend } from "../src/lib/checkIn";

const row = (week, sleep) => ({ week, date: week, sleep, energy: 3, hunger: 3, adherence: 70, note: "" });
describe("sleep trend", () => {
  it("sorts oldest first and takes the last 8 weeks", () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(`2026-0${i < 9 ? 1 : 2}-${String(10 + i).padStart(2, "0")}`, 7));
    const t = sleepTrend(rows);
    expect(t.points).toHaveLength(8);
    expect(t.points.at(-1).week).toBe("2026-02-19");
    expect(t.points[0].week).toBe("2026-01-12");
  });
  it("averages and reads the direction against the previous week", () => {
    const t = sleepTrend([row("2026-11-20", 6), row("2026-11-27", 6.5), row("2026-12-04", 7.5)]);
    expect(t.avg).toBe(6.7);
    expect(t.dir).toBe("up");
    expect(sleepTrend([row("2026-11-27", 7), row("2026-12-04", 6.2)]).dir).toBe("down");
    expect(sleepTrend([row("2026-11-27", 7), row("2026-12-04", 7.1)]).dir).toBe("flat");
  });
  it("ignores bad rows, keeps one entry per week, and handles none", () => {
    const t = sleepTrend([row("2026-11-27", 7), row("2026-11-27", 9), { week: "2026-12-04", sleep: 30 }, null]);
    expect(t.points).toEqual([{ week: "2026-11-27", sleep: 7 }]);
    expect(t.dir).toBe("none");
    expect(sleepTrend([])).toEqual({ points: [], avg: null, dir: "none", scale: 10 });
  });
  it("never scales below 10 hours", () => {
    expect(sleepTrend([row("2026-11-27", 6)]).scale).toBe(10);
    expect(sleepTrend([row("2026-11-27", 11)]).scale).toBe(11);
  });
});
