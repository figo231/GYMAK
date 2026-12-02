// Remembers, per email, that the user ticked the terms box at signup, so the acceptance
// can be recorded (terms_accept RPC) after their first confirmed sign-in, when a session exists.
const KEY = "gymak_terms_pending_v1";
const norm = (e) => String(e || "").trim().toLowerCase();
export function markTermsPending(email, storage = localStorage) { storage.setItem(KEY, norm(email)); }
export function termsPendingFor(email, storage = localStorage) { const v = storage.getItem(KEY); return !!v && v === norm(email); }
export function clearTermsPending(storage = localStorage) { storage.removeItem(KEY); }
