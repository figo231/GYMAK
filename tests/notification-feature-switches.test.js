import { beforeEach, describe, expect, it, vi } from "vitest";

const ln = vi.hoisted(() => ({
  cancel: vi.fn(async () => {}),
  schedule: vi.fn(async () => {}),
  checkPermissions: vi.fn(async () => ({ display: "granted" })),
  requestPermissions: vi.fn(async () => ({ display: "granted" })),
}));
vi.mock("@capacitor/local-notifications", () => ({ LocalNotifications: ln }));

import Store from "../src/lib/store/gymakStore";
import { syncInactivityReminder, syncWeeklyReportReminder } from "../src/lib/push/nativeReminder";
import { INACTIVITY_ID } from "../src/lib/push/inactivity";
import { WEEKLY_REPORT_ID } from "../src/lib/push/weeklyReport";

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

describe("the two reminder switches", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("are on by default, the same as the master switch", () => {
    const st = Store.getSettings();
    expect(st.weeklyReportOn).not.toBe(false);
    expect(st.inactivityOn).not.toBe(false);
  });

  it("persist off and back on", () => {
    Store.setWeeklyReportOn(false);
    Store.setInactivityOn(false);
    expect(Store.getSettings().weeklyReportOn).toBe(false);
    expect(Store.getSettings().inactivityOn).toBe(false);
    const written = Object.keys(localStorage)
      .map((k) => localStorage.getItem(k) || "")
      .some((v) => v.includes('"weeklyReportOn":false') && v.includes('"inactivityOn":false'));
    expect(written).toBe(true);
    Store.setWeeklyReportOn(true);
    Store.setInactivityOn(true);
    expect(Store.getSettings().weeklyReportOn).toBe(true);
    expect(Store.getSettings().inactivityOn).toBe(true);
  });

  it("an older saved state without the keys comes back on, not off", async () => {
    Store.setWeeklyReportOn(true);
    const key = Object.keys(localStorage).find((k) => (localStorage.getItem(k) || "").includes('"weeklyReportOn"'));
    expect(key).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem(key));
    delete saved.settings.weeklyReportOn;
    delete saved.settings.inactivityOn;
    localStorage.setItem(key, JSON.stringify(saved));
    vi.resetModules();
    const fresh = (await import("../src/lib/store/gymakStore")).default;
    const st = fresh.getSettings();
    expect(st.weeklyReportOn).toBe(true);
    expect(st.inactivityOn).toBe(true);
  });

  it("off cancels the Friday report and does not arm it", async () => {
    const ok = await syncWeeklyReportReminder({ enabled: false });
    expect(ok).toBe(false);
    expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: WEEKLY_REPORT_ID }] });
    expect(ln.schedule).not.toHaveBeenCalled();
  });

  it("on still arms the Friday report", async () => {
    const ok = await syncWeeklyReportReminder({ enabled: true });
    expect(ok).toBe(true);
    expect(ln.schedule).toHaveBeenCalledTimes(1);
  });

  it("off cancels the absence nudge and does not arm it", async () => {
    const ok = await syncInactivityReminder([todayIso()], { enabled: false });
    expect(ok).toBe(false);
    expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: INACTIVITY_ID }] });
    expect(ln.schedule).not.toHaveBeenCalled();
  });

  it("on still arms the absence nudge", async () => {
    const ok = await syncInactivityReminder([todayIso()], { enabled: true });
    expect(ok).toBe(true);
    expect(ln.schedule).toHaveBeenCalledTimes(1);
  });
});
