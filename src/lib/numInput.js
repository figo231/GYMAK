// Numbers the way people actually type them on an Arabic keyboard: Arabic-Indic
// digits (٧٥), the Arabic decimal separator (٫) and a comma for the decimal
// point. parseFloat("1,5") silently returns 1, which used to log 1 kg instead
// of 1.5, and parseFloat("12abc") silently returns 12, so every user-typed
// number goes through here instead: either a real number or null.
const AR = "٠١٢٣٤٥٦٧٨٩";
const FA = "۰۱۲۳۴۵۶۷۸۹";

export function parseNumberInput(value) {
  let s = String(value ?? "").trim();
  if (!s) return null;
  s = s.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));
  s = s.replace(/٬/g, "").replace(/[\s\u00A0]/g, "").replace(/٫/g, ".");
  if (s.includes(",") && s.includes(".")) s = s.replace(/,/g, ""); // 1,234.5
  else s = s.replace(/,/g, "."); // 1,5
  if (!/^-?\d*\.?\d+$/.test(s)) return null; // "12abc", "1.2.3", "-", "."
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
