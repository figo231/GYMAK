import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildMonthlyReportPng, saveMonthlyReport } from "../src/lib/share/monthlyReport";

// A canvas stand-in: jsdom has no 2d context, so the drawing call is counted instead of run.
const stubCanvas = () => {
  const calls = { drawn: 0 };
  const ctx = new Proxy({}, {
    get: (_t, k) => {
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
      if (k === "canvas") return { width: 1080, height: 1350 };
      return typeof k === "string" ? () => { calls.drawn += 1; } : undefined;
    },
    set: () => true,
  });
  const canvas = {
    width: 0, height: 0, getContext: () => ctx,
    toBlob: (cb) => cb(new Blob(["png"], { type: "image/png" })),
  };
  return { canvas, calls };
};

const fullStore = () => ({
  getWorkoutDaysInRange: () => 16,
  getSetsInRange: () => 232,
  getTonnage: () => 61000,
  getRecentPRs: () => [{ date: "2099-01-01", exerciseName: "سكوات", weight: 105 }],
  getWeightDiffOverDays: () => ({ diff: -2.4, from: 88.4, to: 86 }),
  getWeightHistory: () => [{ date: "2099-01-02", weight: 86 }, { date: "2099-01-01", weight: 88 }],
  getFoodLogs: () => ({ "2099-01-02": { items: [{ kcal: 500 }] } }),
  getKcalInRange: () => 2140,
  getNutritionAdherentDays: () => 18,
});
const emptyStore = () => ({ getWorkoutDaysInRange: () => 0, getSetsInRange: () => 0, getTonnage: () => 0, getRecentPRs: () => [], getWeightHistory: () => [], getFoodLogs: () => {} });

describe("monthly report entry point", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    globalThis.URL.createObjectURL = vi.fn(() => "blob:month");
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it("draws the card from the store and returns a png", async () => {
    const { canvas, calls } = stubCanvas();
    const r = await buildMonthlyReportPng(fullStore(), { unit: "كجم", makeCanvas: () => canvas });
    expect(r.ok).toBe(true);
    expect(r.blob.type).toBe("image/png");
    expect(r.data.trainedDays).toBe(16);
    expect(calls.drawn).toBeGreaterThan(50);
  });

  it("draws nothing and says why when the month has no data", async () => {
    const { canvas, calls } = stubCanvas();
    const r = await buildMonthlyReportPng(emptyStore(), { makeCanvas: () => canvas });
    expect(r).toMatchObject({ ok: false, reason: "empty" });
    expect(calls.drawn).toBe(0);
  });

  it("saves the file when the phone cannot share it", async () => {
    const { canvas } = stubCanvas();
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const r = await saveMonthlyReport(fullStore(), { makeCanvas: () => canvas });
    expect(r.saved).toBe(true);
    expect(clicked).toHaveBeenCalledOnce();
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledOnce();
  });

  it("uses the share sheet when the phone supports it, and does not also download", async () => {
    const { canvas } = stubCanvas();
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    const r = await saveMonthlyReport(fullStore(), { makeCanvas: () => canvas });
    expect(r.shared).toBe(true);
    expect(share).toHaveBeenCalledOnce();
    expect(clicked).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
