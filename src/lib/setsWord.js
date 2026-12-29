// "1 set" vs "5 sets" in English, and the Arabic count rules: one مجموعة,
// 2 to 10 مجموعات, 11 and up مجموعة again. Used wherever a set count is shown
// next to its label, so a single set never reads as "1 sets".
import { tx } from "./i18n/tx";

export function setsWord(count) {
  const n = Number(count) || 0;
  if (n === 1) return tx("مجموعة", "set");
  if (n >= 2 && n <= 10) return tx("مجموعات", "sets");
  return tx("مجموعة", "sets");
}
