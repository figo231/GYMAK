import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { signupLandsIn } from "../src/lib/authLogic";
import { createWorkoutSession, nextWorkoutSet, workoutSummary, finishWorkoutSession, formatDuration, secondsToMinutes, minutesToSeconds, maxRepsFor } from "../src/lib/workoutSession";
import { sharePayload, shareText } from "../src/lib/shareLink";

const register = readFileSync("src/pages/Auth/Register.jsx", "utf8");
const food = readFileSync("src/pages/Food/Food.jsx", "utf8");
const player = readFileSync("src/pages/Workout/WorkoutPlayer.jsx", "utf8");
const backups = readFileSync("src/pages/Profile/Backups.jsx", "utf8");

describe("signup with a live session goes straight in", () => {
  it("recognises a session and only then lands in the app", () => {
    expect(signupLandsIn({ data: { user: { id: "u1" }, session: { user: { id: "u1" } } } })).toBe(true);
    expect(signupLandsIn({ data: { user: { id: "u1" }, session: null } })).toBe(false);
    expect(signupLandsIn({ data: { session: { user: { id: "u1" } } }, duplicate: true })).toBe(false);
    expect(signupLandsIn({ error: { message: "x" }, data: { session: { user: { id: "u1" } } } })).toBe(false);
    expect(signupLandsIn(null)).toBe(false);
  });
  it("Register navigates back to the page that asked for an account, not to login", () => {
    expect(register).toContain("signupLandsIn(res)");
    expect(register).toMatch(/navigate\(typeof from === "string" && from\.startsWith\("\/"\) \? from : "\/", \{ replace: true \}\)/);
    expect(register).toContain("location.state?.from");
  });
});

describe("food logging never claims a save that failed", () => {
  let S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore.js")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
  });

  it("returns null and keeps the log unchanged when the local write fails", () => {
    const items = [{ name: "عيش بلدي", grams: 100, kcal: 250, protein: 8, carbs: 50, fat: 1 }];
    const before = JSON.stringify(S.getTodayFoodLog());
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw Error("quota"); });
    expect(S.logFoodEntries(items)).toBeNull();
    spy.mockRestore();
    expect(JSON.stringify(S.getTodayFoodLog())).toBe(before);
    expect(S.logFoodEntries(items)).not.toBeNull();
    expect(S.getTodayFoodLog().items).toHaveLength(1);
  });

  it("the food screen keeps what was typed when the save fails", () => {
    expect(food).toContain("const saved = Store.logFoodEntries(preview);");
    expect(food).toContain("if (!saved) { toast(tx(\"مقدرناش نحفظ الأكل. اللي كتبته لسه موجود، راجع مساحة الجهاز وجرّب تاني.\")); return; }");
    // the input is only cleared after a successful write
    expect(food.indexOf("setPreview(null); setText(\"\");")).toBeGreaterThan(food.indexOf("if (!saved)"));
  });
});

describe("cardio is read and logged in minutes and seconds", () => {
  const walk = () => [{ id: "treadmill-brisk-walk", name: "مشي سريع", sets: 1, reps: 1200, unit: "sec" }];

  it("keeps a 20-minute goal as 1200 seconds instead of cutting it to 100", () => {
    const s = createWorkoutSession({ id: "s", owner: "o", title: "كارديو", exercises: walk() });
    expect(s.exercises[0].reps).toBe(1200);
    expect(formatDuration(s.exercises[0].reps)).toBe("20:00");
  });

  it("accepts the 20 minutes as a logged set", () => {
    const s = createWorkoutSession({ id: "s", owner: "o", title: "كارديو", exercises: walk() });
    const r = nextWorkoutSet(s, { exerciseId: "treadmill-brisk-walk", requestId: "r1", weight: 0, reps: 1200, now: 1000 });
    expect(r.session.exercises[0].completed).toHaveLength(1);
    expect(workoutSummary(r.session).allDone).toBe(true);
    expect(finishWorkoutSession(r.session, 2000).status).toBe("completed");
  });

  it("still rejects impossible reps on a counted exercise", () => {
    const s = createWorkoutSession({ id: "s", owner: "o", title: "Push", exercises: [{ id: "bench", sets: 3, reps: 10 }] });
    expect(() => nextWorkoutSet(s, { exerciseId: "bench", requestId: "r1", weight: 40, reps: 501 })).toThrow("invalid_workout_set");
    expect(maxRepsFor("reps")).toBe(500);
    expect(maxRepsFor("sec")).toBe(7200);
  });

  it("converts minutes to seconds without losing half minutes", () => {
    expect(minutesToSeconds("20")).toBe(1200);
    expect(minutesToSeconds(20.5)).toBe(1230);
    expect(secondsToMinutes(1230)).toBe(20.5);
    expect(formatDuration(1230)).toBe("20:30");
    expect(minutesToSeconds("0")).toBe(0);
  });

  it("the workout screen asks for minutes on a timed exercise", () => {
    expect(player).toContain("isTimed(current.unit)");
    expect(player).toContain("minutesToSeconds(reps)");
    expect(player).toContain("formatDuration(current.reps)");
  });
});

describe("copying the shopping list copies the food, not just the link", () => {
  it("keeps the text and adds the link", () => {
    const out = sharePayload({ text: "الأسبوع 1\nعيش بلدي (جاف) — 700 جم", url: "https://gymak-eight.vercel.app/welcome" });
    expect(out).toContain("عيش بلدي");
    expect(out).toContain("700 جم");
    expect(out).toContain("https://gymak-eight.vercel.app/welcome");
    expect(sharePayload({ text: "x", url: "" })).toBe("x");
  });
  it("falls back to the clipboard with the same text when system share is unavailable", async () => {
    const writeText = vi.fn(async () => {});
    const originalShare = navigator.share;
    const originalClip = navigator.clipboard;
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const r = await shareText({ title: "t", text: "عيش بلدي — 700 جم", url: "https://x.test/welcome" });
    expect(r).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("عيش بلدي — 700 جم\nhttps://x.test/welcome");
    Object.defineProperty(navigator, "share", { value: originalShare, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: originalClip, configurable: true });
  });
});

describe("the backup screen says exactly what comes back", () => {
  it("names what the data file restores and offers the separate photos file", () => {
    expect(backups).toContain("ملف النسخة بيرجّع: أيام التمرين والسجل والأوزان والأكل والقياسات والمياه والتحدي. الصور ليها ملف تاني لوحدها.");
    expect(backups).toContain("تصدير الصور والتحدي");
    expect(backups).toContain("استيراد صور وتحدي");
    expect(backups).toContain("validateMedia(text)");
  });
});
