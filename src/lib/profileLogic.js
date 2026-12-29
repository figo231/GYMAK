import { appLocale } from "./i18n/locale";
import {validSavedState} from "./savedStateShape";
// Pure helpers for the Profile / Account pages.
import { localISO, shiftISO } from "./dateKey";
import { tx, txf } from "./i18n/tx";
import { isEn } from "./i18n/lang";

export const HEIGHT_RANGE = [100, 250];
export const GOAL_RANGE_KG = [30, 300];
export const validHeight = (cm) => Number.isFinite(cm) && cm >= HEIGHT_RANGE[0] && cm <= HEIGHT_RANGE[1];
export const validGoalKg = (kg) => Number.isFinite(kg) && kg >= GOAL_RANGE_KG[0] && kg <= GOAL_RANGE_KG[1];

// BMI categories are the WHO adult cut-offs (18.5, 25, 30), https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight
// BMI is a screening number: it does not tell muscle from fat, and the same cut-offs are used for every adult here.
export function bmiCategory(bmi) {
  if (bmi == null || !Number.isFinite(Number(bmi)) || bmi <= 0) return "";
  if (bmi < 18.5) return tx("نحافة");
  if (bmi < 25) return tx("طبيعي");
  if (bmi < 30) return tx("زيادة وزن");
  return tx("سمنة");
}

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
// Resolved per call: the month names used to be translated once at import, which
// froze them in Arabic, so an English profile read "Member since 14 ديسمبر 2026".
export function arDateFull(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return iso || "";
  if (isEn()) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `${+m[3]} ${tx(MONTHS[+m[2] - 1])} ${m[1]}`;
}

// Warning (never a block) shown after someone saves a goal weight that lands under the WHO "underweight"
// line (BMI 18.5) for their height. Returns "" when there is nothing to say or the height is unknown.
export function goalWeightWarning(goalKg, heightCm) {
  const g = Number(goalKg), h = Number(heightCm);
  if (!Number.isFinite(g) || !Number.isFinite(h) || h < HEIGHT_RANGE[0] || h > HEIGHT_RANGE[1]) return "";
  const bmi = g / ((h / 100) ** 2);
  if (bmi >= 18.5) return "";
  return tx("ملحوظة: الوزن المستهدف ده يدّي مؤشر كتلة جسم تحت 18.5 (أقل من الوزن الطبيعي حسب منظمة الصحة العالمية). اتكلم مع دكتور أو أخصائي تغذية قبل ما تمشي عليه.");
}

// One honest line for the AI-coach card, based on real activity.
export function coachLine(workoutDays, today = localISO()) {
  if (!workoutDays || !workoutDays.length) return tx("اسأل المدرب عن تمرينك وأكلك");
  const set = new Set(workoutDays);
  if (set.has(today)) return tx("كمّلت تمرين النهارده. اسأله عن الأكل والراحة");
  let gap = 1;
  while (gap < 60 && !set.has(shiftISO(today, -gap))) gap++;
  if (gap === 1) return tx("اسأله إيه تمرين النهارده بعد تمرينة امبارح");
  if (gap >= 60) return tx("ارجع للتمرين. اسأله يبدّيك منين");
  // The unit is part of the sentence, so it has to be translated with it:
  // passing the Arabic "أيام" straight through printed "2 أيام since your last
  // workout" on an English account.
  return txf(`عدّى {0} {1} من آخر تمرين. اسأله إيه تمرين النهارده`, [gap, gap <= 10 ? tx("أيام", "days") : tx("يوم", "day")]);
}

// Local keys wiped by "reset all data" (identity, theme and sync bookkeeping stay).
// Besides the main state this covers every other key that holds personal data:
// challenges, cached reports, the notification inbox, the crash log, the remote-content
// cache, and the full-state copies made before migration and before a file import —
// otherwise a "wipe this device" would silently leave full copies behind on a shared phone.
export const RESET_KEYS = ["gymak_state_v1", "gymak_measure_v1", "gymak_water_v1", "gymak_rest_v1",
  "gymak_challenge30_v1", "gymak_weekly_challenge_v1", "gymak_weekly_report_v1",
  "gymak_inbox_v1", "gymak_inbox_dismissed_v1", "gymak_crash_buffer_v1", "gymak_remote_content_v1",
  "gymak_migration_snapshot_v1", "gymak_before_import_v1"];
export const RESET_DBS = ["gymak_photos_v1", "gymak_exmedia_v1", "gymak_chat_photos_v1", "gymak-backups"];
export async function clearLocalData(storage = localStorage, idb = typeof indexedDB !== "undefined" ? indexedDB : null) {
  RESET_KEYS.forEach((k) => { try { storage.removeItem(k); } catch { /* ignore */ } });
  if (idb) await Promise.all(RESET_DBS.map((n) => new Promise((res) => { try { const r = idb.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch { res(); } })));
}

// Data the user can download. No auth tokens or device ids.
export function exportPayload(storage = localStorage) {
  const read = (k) => { try { return JSON.parse(storage.getItem(k) || "null"); } catch { return null; } };
  return { app: "GYMAK", exportedAt: new Date().toISOString(), state: read("gymak_state_v1"), measurements: read("gymak_measure_v1"), water: read("gymak_water_v1") };
}

// XP shown in the profile header: +25 XP per logged exercise.
export function xpToNext(profile, today = localISO()) {
  const left = Math.max(0, (profile.xpNext || 500) - (profile.xp || 0));
  const exercises = Math.ceil(left / 25);
  const capped = !!(profile.xpDay && profile.xpDay.date === today && profile.xpDay.n >= 10);
  return { exercises, nextLevel: (profile.level || 1) + 1, capped };
}

export function timeAgoAr(ts, now = Date.now()) {
  if (!ts) return tx("لسه محصلش مزامنة");
  const sec = Math.round((now - ts) / 1000);
  if (sec < 60) return tx("من كذا ثانية");
  const min = Math.round(sec / 60);
  if (min < 60) return txf(`من {0} دقيقة`, [min]);
  const hr = Math.round(min / 60);
  if (hr < 24) return txf(`من {0} ساعة`, [hr]);
  return new Date(ts).toLocaleDateString(appLocale());
}

// Validates a backup file made by exportPayload(). Returns { ok, error?, payload? }.
export function parseBackup(text) {
  if (typeof text !== "string" || text.length > 5 * 1024 * 1024) return { ok: false, error: tx("الملف كبير أو غير صالح.") };
  let p;
  try { p = JSON.parse(text); } catch { return { ok: false, error: tx("الملف مش نسخة GYMAK صالحة.") }; }
  const st = p && p.state;
  const good = p?.app==='GYMAK'&&validSavedState(st,{requireCore:true});
  if (!good) return { ok: false, error: tx("الملف مش نسخة GYMAK صالحة.") };
  if (p.measurements != null && !Array.isArray(p.measurements)) return { ok: false, error: tx("قياسات الجسم في الملف تالفة.") };
  return { ok: true, payload: p };
}
export function applyBackup(payload, storage = localStorage) {
  if(!validSavedState(payload?.state,{requireCore:true}))throw Error('invalid_backup');
  const next={gymak_state_v1:JSON.stringify(payload.state)};
  if(payload.measurements)next.gymak_measure_v1=JSON.stringify(payload.measurements);
  if(payload.water)next.gymak_water_v1=JSON.stringify(payload.water);
  const previous=Object.fromEntries(Object.keys(next).map(k=>[k,storage.getItem(k)]));
  // Keep an original recovery copy before the first multi-key change.
  storage.setItem('gymak_before_import_v1',JSON.stringify({at:Date.now(),data:previous}));
  try {for(const [key,value] of Object.entries(next))storage.setItem(key,value);}
  catch(error){for(const [key,value] of Object.entries(previous)){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{/* original recovery snapshot remains */}}throw error;}

}

export function exercisesWord(n) { if (isEn()) return n === 1 ? "exercise" : "exercises"; return n === 1 ? "تمرين" : n === 2 ? "تمرينين" : n >= 3 && n <= 10 ? "تمارين" : "تمرين"; }

// CSV (opens in Excel). UTF-8 BOM so Arabic shows correctly. Sections: weight, food, exercises.
const csvCell = (v) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s; // block formula injection
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export function buildCsv(state, nameOf = (id) => id) {
  const s = state || {};
  const rows = [[tx("النوع"), tx("التاريخ"), tx("الاسم"), tx("قيمة 1"), tx("قيمة 2"), tx("قيمة 3"), tx("قيمة 4")]];
  for (const w of s.weightLogs || []) rows.push([tx("وزن"), w.date, tx("الوزن (كجم)"), w.weight, w.bodyFat ?? "", "", ""]);
  for (const d of s.foodLog || []) for (const it of d.items || []) rows.push([tx("أكل"), d.date, it.name, it.grams, it.kcal, it.protein, it.carbs]);
  for (const [id, logs] of Object.entries(s.exerciseLogs || {})) for (const l of logs || []) rows.push([tx("تمرين"), l.date, nameOf(id), l.weight, l.sets, l.reps, ""]);
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

/**
 * The "old data transfer" row only means something when this device actually has
 * data to transfer (or a transfer already failed). A brand-new account with an
 * empty device was being shown a pending transfer that would never happen.
 */
export function shouldShowMigrationRow({ lastMigration, isMigrating, hasLocalData } = {}) {
  if (isMigrating) return true;
  if (lastMigration && lastMigration.status === "failed") return true;
  return !!hasLocalData;
}
