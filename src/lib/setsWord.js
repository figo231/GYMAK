// "1 set" vs "5 sets" in English, and the Arabic count rules: one مجموعة,
// 2 to 10 مجموعات, 11 and up مجموعة again. Used wherever a set count is shown
// next to its label, so a single set never reads as "1 sets".
//
// The English words are written here rather than passed through tx()'s second
// argument: the dictionary already owns the Arabic "مجموعة" key and would
// return its own English for it, overriding the count-aware word.
import { isEn } from "./i18n/lang";

export function setsWord(count) {
  const n = Number(count) || 0;
  if (isEn()) return n === 1 ? "set" : "sets";
  if (n === 1) return "مجموعة";
  if (n >= 2 && n <= 10) return "مجموعات";
  return "مجموعة";
}
