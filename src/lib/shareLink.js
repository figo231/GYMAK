export const APP_URL = "https://gymak-eight.vercel.app/welcome";
export function programLink(id) { return `${APP_URL}?p=${encodeURIComponent(id)}`; }
export function programIdFromSearch(search, validIds) {
  try { const id = new URLSearchParams(search).get("p"); return id && validIds.includes(id) ? id : null; } catch { return null; }
}
// The clipboard fallback copies what the user actually wanted to send: the
// text (meal names and quantities) plus the link, never the link alone.
export function sharePayload({ text, url }) {
  const body = String(text || "").trim();
  const link = String(url || "").trim();
  if (body && link) return `${body}\n${link}`;
  return body || link;
}
export async function shareText({ title, text, url }) {
  if (navigator.share) { try { await navigator.share({ title, text, url }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancelled"; } }
  try { await navigator.clipboard.writeText(sharePayload({ text, url })); return "copied"; } catch { return "failed"; }
}
