// The muscle chips and sort options the exercise library and the picker share,
// so both screens always offer the same filters.
import { tx } from "../../lib/i18n/tx";
import { isEn } from "../../lib/i18n/lang";
import { GLUTES_FILTER } from "../../lib/content/womenRegions43";

export const FILTERS = [
  { m: "all", label: tx("الكل") },
  { m: "chest", color: "var(--muscle-chest)", label: tx("صدر") },
  { m: "back", color: "var(--muscle-back)", label: tx("ظهر") },
  { m: "shoulders", color: "var(--muscle-shoulders)", label: tx("أكتاف") },
  { m: "legs", color: "var(--muscle-legs)", label: tx("أرجل") },
  { m: "arms", color: "var(--muscle-arms)", label: tx("ذراعين") },
  { m: "core", color: "var(--muscle-core)", label: tx("بطن") },
  { m: "cardio", color: "#f59e0b", label: isEn() ? "Cardio" : "كارديو" },
];

export const SORTS = [
  { k: "default", label: tx("الترتيب الأصلي") },
  { k: "alpha", label: tx("أبجدي") },
  { k: "recent", label: tx("آخر تمرين") },
];

// Women get the glute zone chip right after the leg chip.
export function muscleFilters(isFemale) {
  if (!isFemale) return FILTERS;
  return [...FILTERS.slice(0, 5), { m: GLUTES_FILTER.m, color: GLUTES_FILTER.color, label: isEn() ? GLUTES_FILTER.en : GLUTES_FILTER.ar }, ...FILTERS.slice(5)];
}
