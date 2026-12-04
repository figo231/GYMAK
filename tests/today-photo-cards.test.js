import { describe, it, expect } from "vitest";
import { todayWorkoutCardData } from "../src/lib/share/shareCard";
import { lastPhotoDay, photoGapDays, photoReminderDue, weeklyPhotoNotification, WEEKLY_PHOTO_ID, WEEKLY_PHOTO_DAYS } from "../src/lib/photos/photoReminder";

describe("today's workout card", () => {
  it("shows the volume lifted when there is any", () => {
    const c = todayWorkoutCardData({ done: 4, sets: 18, tonnage: 7250 }, "كجم", (x) => x);
    expect(c.kind).toBe("today");
    expect(c.big).toBe("7,250");
    expect(c.unit).toBe("كجم");
    expect(c.sub).toContain("18");
  });

  it("falls back to sets for bodyweight or timed work", () => {
    const c = todayWorkoutCardData({ done: 3, sets: 12, tonnage: 0 }, "كجم", (x) => x);
    expect(c.big).toBe("12");
    expect(c.unit).toBe("مجموعة");
  });

  it("converts to pounds and refuses an empty day", () => {
    const c = todayWorkoutCardData({ done: 1, sets: 5, tonnage: 100 }, "رطل", (x) => Math.round(x * 2.20462));
    expect(c.big).toBe("220");
    expect(todayWorkoutCardData({ done: 0, sets: 0, tonnage: 0 })).toBe(null);
    expect(todayWorkoutCardData()).toBe(null);
  });
});

describe("weekly photo reminder", () => {
  const d = (y, m, day) => new Date(y, m - 1, day, 12, 0, 0, 0);
  const photos = [{ date: "2026-11-20" }, { date: "2026-11-27" }, { date: "2026-11-10" }];

  it("reads the newest photo, not the last one added", () => {
    expect(lastPhotoDay(photos)).toBe("2026-11-27");
    expect(lastPhotoDay([])).toBe(null);
    expect(lastPhotoDay([{ date: "junk" }, null])).toBe(null);
  });

  it("counts whole days and only calls a week a week", () => {
    expect(photoGapDays(photos, d(2026, 12, 4))).toBe(7);
    expect(photoReminderDue(photos, d(2026, 12, 3))).toBe(false);
    expect(photoReminderDue(photos, d(2026, 12, 4))).toBe(true);
    expect(photoReminderDue([], d(2026, 12, 4))).toBe(false);
  });

  it("schedules a week after the last photo at the chosen time", () => {
    const n = weeklyPhotoNotification({ photos, now: d(2026, 12, 1), time: "10:00" });
    expect(n.id).toBe(WEEKLY_PHOTO_ID);
    expect(n.at).toEqual(new Date(2026, 11, 4, 10, 0, 0, 0));
    expect(WEEKLY_PHOTO_DAYS).toBe(7);
  });

  it("moves an overdue nudge to tomorrow instead of firing now", () => {
    const n = weeklyPhotoNotification({ photos, now: d(2026, 12, 4), time: "10:00" });
    expect(n.at).toEqual(new Date(2026, 11, 5, 10, 0, 0, 0));
    expect(n.days).toBe(7);
  });

  it("stays quiet for people with no photos yet, and speaks English when asked", () => {
    expect(weeklyPhotoNotification({ photos: [], now: d(2026, 12, 4) })).toBe(null);
    const en = weeklyPhotoNotification({ photos, now: d(2026, 12, 1), lang: "en" });
    expect(en.title).toContain("progress photo");
    expect(en.body).toContain("Same pose");
  });
});
