import { isEn } from "./lang";
// Locale for dates and numbers: follows the app language, not a fixed Arabic locale.
export function appLocale() { return isEn() ? "en-GB" : "ar-EG-u-nu-latn"; }
// Egypt uses Latin digits in app UI, and the rest of the app already builds
// dates with getDate()/getMonth(). Without -u-nu-latn the Intl-formatted
// dates came out with Arabic-Indic digits (١٨) next to Latin ones (18).
