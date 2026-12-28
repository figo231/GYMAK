import { tx } from "./i18n/tx";

// Arabic counts take different forms: 1 عدّة, 2 عدّتين, 3-10 عدّات, 11+ عدّة.
// The app printed "8 عدة" everywhere (which reads as "8 several"), so the counts
// on the strength page and the RIR tag go through here instead of a bare tx().
export function repsWord(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return tx("عدة");
  if (v === 2) return tx("عدّتين");
  if (v >= 3 && v <= 10) return tx("عدّات");
  return tx("عدة");
}

// Same idea for day counts: 1 يوم, 2 يومين, 3-10 أيام, 11+ يوم.
export function daysWord(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return tx("يوم");
  if (v === 2) return tx("يومين");
  if (v >= 3 && v <= 10) return tx("أيام");
  return tx("يوم");
}
