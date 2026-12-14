import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";

const scheduled = [];
vi.mock("@capacitor/local-notifications", () => ({
  LocalNotifications: {
    cancel: vi.fn(async () => {}),
    checkPermissions: vi.fn(async () => ({ display: "granted" })),
    schedule: vi.fn(async (a) => { scheduled.push(a); }),
  },
}));

describe("audit 2 fixes", () => {
  it("Friday report is a one-shot at the next Friday, never a repeating weekday alarm", async () => {
    const { syncWeeklyReportReminder } = await import("../src/lib/push/nativeReminder");
    scheduled.length = 0;
    const ok = await syncWeeklyReportReminder({ time: "20:00", lang: "ar", week: { empty: false, days: 3, sets: 40, kcal: 0 } });
    expect(ok).toBe(true);
    const n = scheduled[0].notifications[0];
    expect(n.schedule.at instanceof Date).toBe(true);
    expect(n.schedule.at.getDay()).toBe(5);
    expect(n.schedule.on).toBeUndefined();
    expect(n.schedule.every).toBeUndefined();
    expect(n.schedule.at.getTime()).toBeGreaterThan(Date.now());
  });

  it("unknown paths show a real not-found screen instead of pretending to be home", () => {
    const src = readFileSync("src/router.jsx", "utf8");
    expect(src).toMatch(/path:\s*"\*",\s*element:\s*<NotFound\s*\/>/);
    expect(src).not.toMatch(/path:\s*"\*",\s*element:\s*<Navigate/);
    const page = readFileSync("src/pages/NotFound/NotFound.jsx", "utf8");
    expect(page).toContain("الصفحة دي مش موجودة");
  });

  it("the photo nudge is armed only when the master notifications switch is not off", () => {
    const src = readFileSync("src/pages/Photos/Photos.jsx", "utf8");
    const i = src.indexOf("notificationsMaster === false");
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(src.indexOf("syncPhotoReminder(photos"));
  });
});
