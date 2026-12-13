import { tx } from "./i18n/tx";
// Page title per path, so the browser tab, history list and share sheet say where you are.
const TITLES = {
  "/": "الرئيسية", "/exercises": "التمارين", "/stats": "الإحصائيات", "/profile": "حسابي", "/food": "الأكل",
  "/history": "تقدّمي", "/measurements": "القياسات", "/strength": "القوة", "/programs": "البرامج", "/messages": "الرسائل",
  "/friends": "الأصدقاء", "/help": "المساعدة", "/photos": "الصور", "/achievements": "الإنجازات", "/warmup": "الإحماء",
  "/supplements": "المكملات", "/meal-plan": "نظامك الغذائي", "/food-swaps": "بدائل الأكل", "/weekly-check-in": "المتابعة الأسبوعية",
  "/notifications": "الإشعارات", "/backups": "النسخ الاحتياطي", "/contact": "تواصل معانا", "/professionals": "المدربين والدكاترة",
  "/supersets": "السوبرسيت", "/tour": "جولة في التطبيق", "/account": "الحساب",
  "/exercises/picker": "اختار تمارينك", "/exercises/hidden": "المخفي", "/programs/setup": "برنامج البداية",
};
export function titleForPath(pathname) {
  const key = String(pathname || "/").replace(/\/+$/, "") || "/";
  const ar = TITLES[key];
  return ar ? `${tx(ar)} — GYMAK` : "GYMAK";
}
// Paths whose page sets its own title.
export function ownsTitle(pathname) { return /^\/exercise\//.test(String(pathname || "")); }
export const ROUTE_TITLE_KEYS = Object.values(TITLES);
