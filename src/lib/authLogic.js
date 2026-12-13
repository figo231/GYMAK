import { tx } from "./i18n/tx";
// Pure helpers for the sign-in screens.
export const MIN_PASSWORD = 8;
export const normalizeEmail = (e) => String(e || "").trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || ""));

// 0..4 plus whether it is acceptable for a NEW password (length >= MIN_PASSWORD).
export function passwordStrength(pw) {
  const p = String(pw || "");
  if (!p) return { score: 0, label: "", ok: false };
  const ok = p.length >= MIN_PASSWORD;
  if (!ok) return { score: 1, label: tx("قصير"), ok };
  let score = 2;
  if (p.length >= 12) score++;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (classes >= 3) score++;
  score = Math.min(4, score);
  return { score, label: ["", tx("قصير"), tx("مقبول"), tx("كويس"), tx("قوي")][score], ok };
}

// Supabase answers a sign-up for an already-registered email with a fake user
// that has no identities (when email confirmation is on). That is NOT a new account.
// A signup that already carries a session (email confirmation off) means the
// person is signed in: go straight to the app instead of the "check your email" screen.
export function signupLandsIn(res) {
  return !!(res && !res.error && !res.duplicate && res.data && res.data.session && res.data.session.user);
}
export function isDuplicateSignup(data) {
  const u = data && data.user;
  return !!u && Array.isArray(u.identities) && u.identities.length === 0;
}

// Reads type / error out of the URL fragment or query Supabase redirects back with.
export function parseAuthUrl(hash = "", search = "") {
  const out = {};
  [hash, search].forEach((raw) => {
    const q = new URLSearchParams(String(raw || "").replace(/^[#?]/, ""));
    if (q.get("type")) out.type = out.type || q.get("type");
    if (q.get("error_code") || q.get("error")) out.error = out.error || q.get("error_code") || q.get("error");
  });
  return out;
}

export function withTimeout(promise, ms = 15000) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "client_timeout" })), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

// Cooldown between two "change password by email" requests, so a double tap or a
// retry loop cannot fire several reset emails (and hit the provider rate limit).
export const PASSWORD_RESET_COOLDOWN_MS = 30000;
export function passwordResetCooldownLeft(lastSentAt, now = Date.now()) {
  if (!Number.isFinite(lastSentAt) || lastSentAt <= 0) return 0;
  const leftMs = PASSWORD_RESET_COOLDOWN_MS - (now - lastSentAt);
  return leftMs > 0 ? Math.ceil(leftMs / 1000) : 0;
}

export const RECOVERY_KEY = "gymak_pw_recovery_v1";
export const RECOVERY_TTL_MS = 60 * 60 * 1000;
export function recoveryActive(storage, now = Date.now()) {
  try { const t = Number(storage.getItem(RECOVERY_KEY)); return t > 0 && now - t < RECOVERY_TTL_MS; } catch { return false; }
}
export function setRecovery(storage, on, now = Date.now()) {
  try { if (on) storage.setItem(RECOVERY_KEY, String(now)); else storage.removeItem(RECOVERY_KEY); } catch { /* ignore */ }
}

// In-app "change password" (signed-in user). Pure checks first, then the caller verifies the current
// password and sets the new one. Returns { code } where code is "" when the form can be submitted.
export function changePasswordFormError({ current, next, confirm }) {
  if (!current) return "need_current";
  if (String(next || "").length < MIN_PASSWORD) return "too_short";
  if (next !== confirm) return "mismatch";
  if (next === current) return "same";
  return "";
}

// verify(current) and update(next) are injected so this runs the same in the app and in tests.
// Order matters: the current password is checked BEFORE anything is changed.
export async function runChangePassword({ verify, update }, { current, next, confirm }) {
  const bad = changePasswordFormError({ current, next, confirm });
  if (bad) return { ok: false, code: bad };
  const v = await verify(current);
  if (v?.error) return { ok: false, code: /invalid login credentials|invalid_credentials/i.test(`${v.error.code || ""} ${v.error.message || ""}`) ? "wrong_current" : "other", error: v.error };
  const u = await update(next);
  if (u?.error) return { ok: false, code: "other", error: u.error };
  return { ok: true, code: "" };
}
