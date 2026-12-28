// Finding a coach or a nutrition doctor by what their card actually says.
// The directory arrives one page of 50 at a time, so this filters what is
// loaded and the page asks for another page while a search comes back empty.
// Arabic is matched loosely on purpose: a user typing «تغذيه» finds «تغذية»,
// and «احمد» finds «أحمد».
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export function normalizeProfessionalText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(TASHKEEL, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every word in the query has to appear somewhere in the name or the bio. */
export function matchProfessional(row, query) {
  const needle = normalizeProfessionalText(query);
  if (!needle) return true;
  if (!row) return false;
  const haystack = normalizeProfessionalText(`${row.name || ""} ${row.bio || ""}`);
  if (!haystack) return false;
  return needle.split(" ").every((word) => haystack.includes(word));
}

export function filterProfessionals(rows, query) {
  const list = Array.isArray(rows) ? rows.filter((r) => r && r.user_id) : [];
  const needle = normalizeProfessionalText(query);
  if (!needle) return list;
  return list.filter((row) => matchProfessional(row, needle));
}

/** True when a search is still empty-handed and another page could help. */
export function shouldLoadMoreForSearch(query, shown, more, already) {
  const needle = normalizeProfessionalText(query);
  if (!needle || !more) return false;
  if (already >= 3) return false;
  return !Array.isArray(shown) || shown.length === 0;
}
