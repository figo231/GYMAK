/* Weekly progress-photo nudge. Photos never leave the device, so this only
   decides when to ask for the next one and what the notification says. */
export const WEEKLY_PHOTO_DAYS = 7;
export const WEEKLY_PHOTO_ID = 4123;

const isDay = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
const hm = (time) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)) ? String(time) : "10:00").split(":").map(Number);

/** The newest photo date, or null when there are no photos yet. */
export function lastPhotoDay(photos) {
  const days = (photos || []).map((p) => p && p.date).filter(isDay).sort();
  return days.length ? days[days.length - 1] : null;
}

/** Whole days since the newest photo (null when there is none). */
export function photoGapDays(photos, now = new Date()) {
  const last = lastPhotoDay(photos);
  if (!last) return null;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const diff = Math.round((Date.parse(today + "T00:00:00") - Date.parse(last + "T00:00:00")) / 86400000);
  return Number.isFinite(diff) && diff >= 0 ? diff : null;
}

/** True when a week has gone by since the last photo. No photos at all is not "due". */
export function photoReminderDue(photos, now = new Date()) {
  const gap = photoGapDays(photos, now);
  return gap != null && gap >= WEEKLY_PHOTO_DAYS;
}

/**
 * The next one-shot nudge: a week after the last photo, at `time`. When that
 * moment has already gone, it lands tomorrow at `time` rather than firing at
 * once while the person is in the app.
 */
export function weeklyPhotoNotification({ photos, now = new Date(), time = "10:00", lang = "ar" } = {}) {
  const last = lastPhotoDay(photos);
  if (!last) return null;
  const [y, m, d] = last.split("-").map(Number);
  const [h, mi] = hm(time);
  let at = new Date(y, m - 1, d + WEEKLY_PHOTO_DAYS, h, mi, 0, 0);
  if (at <= now) at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, mi, 0, 0);
  const gap = photoGapDays(photos, now);
  return {
    id: WEEKLY_PHOTO_ID,
    at,
    days: gap,
    title: lang === "en" ? "GYMAK — progress photo" : "GYMAK — صورة التقدم",
    body: lang === "en"
      ? "A week since your last photo. Same pose, same light: the difference shows."
      : "أسبوع عدى من آخر صورة. نفس الوقفة ونفس النور: الفرق بيبان.",
  };
}
