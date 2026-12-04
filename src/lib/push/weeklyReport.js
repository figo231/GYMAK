/* Friday report reminder: the weekly card already exists on the Dashboard, but
   people only see it if they open the app on Friday. One repeating local
   notification lands Friday evening with the numbers in it, computed at the
   moment it is armed. */
export const WEEKLY_REPORT_ID = 4122;
// Capacitor weekday numbering, 1 = Sunday: 6 = Friday. Same convention as the
// shipped weigh reminder (7 = Saturday), so the plugin reads it the same way.
export const WEEKLY_REPORT_WEEKDAY = 6;

const hm = (time) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)) ? String(time) : "20:00").split(":").map(Number);

/** The next Friday at `time`, strictly after `now`. */
export function nextWeeklyReportAt(now = new Date(), time = "20:00") {
  const [h, m] = hm(time);
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  const day = at.getDay(); // 5 = Friday
  let add = (5 - day + 7) % 7;
  if (add === 0 && at <= now) add = 7;
  at.setDate(at.getDate() + add);
  return at;
}

/**
 * What Friday's notification says. `week` is buildWeekly()'s output; the body
 * carries the real numbers when there are any, and a plain nudge when the week
 * is still empty (an empty report is not worth a notification on its own).
 */
export function weeklyReportNotification({ week = null, lang = "ar", time = "20:00", now = new Date() } = {}) {
  const at = nextWeeklyReportAt(now, time);
  const title = lang === "en" ? "GYMAK — your week" : "GYMAK — تقرير أسبوعك";
  let body;
  if (week && !week.empty) {
    const days = lang === "en" ? `${week.days} workouts` : `${week.days} ${week.days === 1 ? "يوم تمرين" : "أيام تمرين"}`;
    const sets = lang === "en" ? `${week.sets} sets` : `${week.sets} مجموعة`;
    const kcal = week.kcal > 0 ? (lang === "en" ? ` · ${week.kcal} kcal` : ` · ${week.kcal} سعرة`) : "";
    body = `${days} · ${sets}${kcal}` + (lang === "en" ? ". Open for the full report." : ". افتح التقرير الكامل.");
  } else {
    body = lang === "en"
      ? "A new week starts tomorrow. One workout today still counts."
      : "أسبوع جديد بيبدأ بكرة. تمرينة النهاردة لسه بتتحسب.";
  }
  return { id: WEEKLY_REPORT_ID, at, weekday: WEEKLY_REPORT_WEEKDAY, hour: at.getHours(), minute: at.getMinutes(), title, body };
}
