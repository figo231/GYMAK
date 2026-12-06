import { localISO, windowStart } from "../dateKey";
import { tx, txf } from "../i18n/tx";
/* Monthly summary for the report image: the last 30 days of training, weight, PRs and food.
   Pure: the store is passed in, nothing is read from the network. Every number here is either
   counted from the person's own logs or left null so the card can say "مفيش بيانات" instead of
   printing a zero that reads like a real result. */
export const MONTH_DAYS = 30;

export function buildMonthly(store) {
  const start = windowStart(localISO(), MONTH_DAYS);
  const days = store.getWorkoutDaysInRange(MONTH_DAYS) || 0;
  const sets = store.getSetsInRange(MONTH_DAYS) || 0;
  const tonnage = store.getTonnage(MONTH_DAYS) || 0;
  const prs = (store.getRecentPRs(1000) || []).filter((p) => p.date >= start);
  const weightDiff = typeof store.getWeightDiffOverDays === "function" ? store.getWeightDiffOverDays(MONTH_DAYS) : null;
  const weightHistory = typeof store.getWeightHistory === "function" ? store.getWeightHistory(90).filter((w) => w.date >= start) : [];
  // Average calories only over the days that actually have food logged. Dividing by 30 would
  // turn "logged nine days" into a number that looks like a month of eating.
  const foodLogs = typeof store.getFoodLogs === "function" ? store.getFoodLogs() : {};
  const loggedFoodDays = Object.keys(foodLogs || {}).filter((d) => d >= start && Array.isArray(foodLogs[d]?.items) && foodLogs[d].items.length > 0).length;
  const kcalTotal = typeof store.getKcalInRange === "function" ? store.getKcalInRange(MONTH_DAYS) : null;
  const kcalAvg = kcalTotal != null && loggedFoodDays > 0 ? Math.round(kcalTotal / loggedFoodDays) : null;
  const adherentDays = typeof store.getNutritionAdherentDays === "function" ? store.getNutritionAdherentDays(MONTH_DAYS) : null;
  return {
    days: MONTH_DAYS,
    start,
    trainedDays: days,
    sets,
    tonnage,
    prs: prs.length,
    topPr: prs[0] ? { name: prs[0].exerciseName, weight: prs[0].weight } : null,
    weightDiff: weightDiff ? Math.round(weightDiff.diff * 10) / 10 : null,
    weightFrom: weightDiff ? weightDiff.from : null,
    weightTo: weightDiff ? weightDiff.to : null,
    weightSeries: weightHistory.map((w) => ({ date: w.date, weight: w.weight })),
    loggedFoodDays,
    kcalAvg,
    adherentDays,
    empty: days === 0 && sets === 0 && weightHistory.length === 0 && loggedFoodDays === 0,
  };
}

export function monthlyHeadline(m) {
  if (!m || m.empty) return tx("الشهر ده لسه فاضي. أول تمرينة بتبدأ الحكاية.");
  if (m.prs > 0) return txf(`شهر فيه {0} {1}`, [m.prs, m.prs === 1 ? tx("رقم قياسي جديد") : tx("أرقام قياسية جديدة")]);
  if (m.trainedDays >= 12) return tx("شهر منتظم. ده اللي بيبني الفرق.");
  if (m.trainedDays > 0) return tx("شهر فيه تمرين. كمّل عليه.");
  return tx("شهر من غير تمرين مسجل. بكرة بداية جديدة.");
}

// The four figures the card shows, each already worded so the card draws text and nothing else.
export function monthlyRows(m, unit = tx("كجم")) {
  if (!m) return [];
  return [
    { key: "weight", label: tx("الوزن"), value: m.weightDiff == null ? tx("مفيش قياسين") : `${m.weightDiff > 0 ? "+" : ""}${m.weightDiff}`.replace("-", "−"), unit: m.weightDiff == null ? "" : unit, note: m.weightFrom != null ? txf(`من {0} إلى {1}`, [m.weightFrom, m.weightTo]) : tx("سجّل وزنك عشان يظهر هنا") },
    { key: "days", label: tx("أيام التمرين"), value: String(m.trainedDays), unit: txf(`من {0}`, [m.days]), note: txf(`{0} مجموعة`, [m.sets]) },
    { key: "prs", label: tx("أرقام قياسية"), value: String(m.prs), unit: "", note: m.topPr ? txf(`{0} · {1} {2}`, [m.topPr.name, m.topPr.weight, unit]) : tx("مفيش رقم جديد الشهر ده") },
    { key: "kcal", label: tx("متوسط السعرات"), value: m.kcalAvg == null ? "—" : String(m.kcalAvg), unit: m.kcalAvg == null ? "" : tx("سعرة/يوم"), note: m.kcalAvg == null ? tx("مسجلش أكل الشهر ده") : txf(`في {0} يوم مسجل`, [m.loggedFoodDays]) },
  ];
}
