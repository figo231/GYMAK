import { localISO } from "../dateKey";

// "You have been away" nudge. Pure: the caller schedules it, this only decides
// whether a third day off is coming and when that notification should land.
export const INACTIVITY_DAYS = 3;
export const INACTIVITY_ID = 4121;

const isDay = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

/** Whole days since the last workout day, or null when there is no usable history. */
export function daysSinceLastWorkout(trainedDates, now = new Date()) {
  const days = (trainedDates || []).filter(isDay).sort();
  if (!days.length) return null;
  const diff = Math.round((Date.parse(localISO(now) + "T00:00:00") - Date.parse(days[days.length - 1] + "T00:00:00")) / 86400000);
  return Number.isFinite(diff) && diff >= 0 ? diff : null;
}

/**
 * The one notification predicted for the third day off.
 * Returns null when there is no history, when the person is already past the
 * third day (they are in the app right now, so nagging adds nothing), or when
 * that moment has already gone by.
 */
export function inactivityNotification({ trainedDates, now = new Date(), time = "19:00", lang = "ar" } = {}) {
  const gap = daysSinceLastWorkout(trainedDates, now);
  if (gap == null || gap >= INACTIVITY_DAYS) return null;
  const last = (trainedDates || []).filter(isDay).sort().pop();
  const [y, m, d] = last.split("-").map(Number);
  const [h, mi] = (/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : "19:00").split(":").map(Number);
  const at = new Date(y, m - 1, d + INACTIVITY_DAYS, h, mi, 0, 0);
  if (at <= now) return null;
  return {
    id: INACTIVITY_ID,
    at,
    days: gap,
    title: "GYMAK",
    body: lang === "en"
      ? "Three days off. Got 10 minutes? A quick workout is ready in the app."
      : "عدّى 3 أيام من غير تمرين. عندك 10 دقايق؟ تمرين سريع جاهز في التطبيق.",
  };
}
