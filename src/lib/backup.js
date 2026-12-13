import {validSavedState} from "./savedStateShape";
import { tx } from "./i18n/tx";
import { localISO } from "./dateKey";
import { currentOwner, DEVICE } from "./localOwner";
import { listPhotos, addPhoto, blobToDataUrl, dataUrlToBlob, photoScope, photoOwner } from "./photos/photos";
// Local automatic backups of the app data. Snapshots live in IndexedDB (own database, separate from photos).
// Pure helpers are exported for tests; the IndexedDB parts are small and guarded.
// Every snapshot carries the account it was taken for: two accounts on one phone never see each other's.
export const STATE_KEY = "gymak_state_v1";
export const KEEP = 5;
export const MIN_GAP_MS = 20 * 3600 * 1000; // at most about one automatic snapshot a day
const DB = "gymak-backups", STORE = "snaps";

export function summarize(text) {
  try {
    const s = JSON.parse(text);
    return {
      workoutDays: Array.isArray(s.workoutDays) ? s.workoutDays.length : 0,
      weights: Array.isArray(s.weightLogs) ? s.weightLogs.length : 0,
      foodDays: Array.isArray(s.foodLog) ? s.foodLog.length : 0,
    };
  } catch { return null; }
}

export const EXTRA_KEYS = { measurements: "gymak_measure_v1", water: "gymak_water_v1" };
export const CHALLENGE_KEYS = { challenge30: "gymak_challenge30_v1", weekly: "gymak_weekly_challenge_v1" };

// Water and measurements live outside the synced state, so a day with only
// water or a measurement is still real data worth snapshotting.
export function hasExtraData(extras) {
  if (!extras || typeof extras !== "object") return false;
  const days = extras.water && extras.water.days;
  if (days && typeof days === "object" && Object.values(days).some((ml) => Number(ml) > 0)) return true;
  const m = extras.measurements;
  if (Array.isArray(m) ? m.length > 0 : !!(m && typeof m === "object" && Object.keys(m).length)) return true;
  return false;
}

export function isMeaningful(sum, extras) {
  if (!sum) return false;
  if (sum.workoutDays + sum.weights + sum.foodDays > 0) return true;
  return hasExtraData(extras);
}

// Accepts both formats: the raw state JSON and the profile export ({app:"GYMAK", state, measurements, water}).
export function unwrapBackup(text) {
  try {
    const o = JSON.parse(text);
    if (o && o.app === "GYMAK" && o.kind === "media") return { stateText: text, extras: null, media: true };
    if (o && o.app === "GYMAK" && o.state && typeof o.state === "object") {
      const extras = {};
      if (o.measurements != null) extras.measurements = o.measurements;
      if (o.water != null) extras.water = o.water;
      if (o.challenges != null && typeof o.challenges === "object") extras.challenges = o.challenges;
      return { stateText: JSON.stringify(o.state), extras };
    }
  } catch { /* handled by the caller */ }
  return { stateText: text, extras: null };
}
function readExtras() {
  const extras = {};
  for (const [name, key] of Object.entries(EXTRA_KEYS)) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); if (v != null) extras[name] = v; } catch { /* skip */ } }
  const ch = readChallenges();
  if (Object.keys(ch).length) extras.challenges = ch;
  return extras;
}
function readChallenges() {
  const out = {};
  for (const [name, key] of Object.entries(CHALLENGE_KEYS)) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); if (v != null) out[name] = v; } catch { /* skip */ } }
  return out;
}

export function validateBackup(input) {
  const text = typeof input === "string" ? unwrapBackup(input).stateText : input;
  if (typeof text !== "string" || text.length < 2 || text.length > 20 * 1024 * 1024) return { ok: false, error: tx("الملف مش صالح.") };
  let s;
  try { s = JSON.parse(text); } catch { return { ok: false, error: tx("الملف مش نسخة GYMAK صالحة.") }; }
  if (!s || typeof s !== "object" || Array.isArray(s)) return { ok: false, error: tx("الملف مش نسخة GYMAK صالحة.") };
  if (!validSavedState(s,{requireCore:true})) return { ok: false, error: tx("الملف مش نسخة GYMAK صالحة.") };
  return { ok: true, summary: summarize(text) };
}
export function shouldSnapshot(lastTs, now = Date.now()) { return !lastTs || now - lastTs >= MIN_GAP_MS; }
export function prune(list, keep = KEEP) {
  const manual = list.filter((x) => x.kind !== "auto");
  const auto = list.filter((x) => x.kind === "auto").sort((a, b) => b.ts - a.ts).slice(0, keep);
  return [...manual.sort((a, b) => b.ts - a.ts).slice(0, keep), ...auto].sort((a, b) => b.ts - a.ts);
}

// Storage behind the snapshots. Same shape as the photo adapter, so the
// per-account rules can be proven in tests without a browser database.
export function createSnapIdbAdapter(idb = typeof indexedDB !== "undefined" ? indexedDB : null) {
  if (!idb) return null;
  const open = () => new Promise((res, rej) => {
    const r = idb.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    try {
      return await new Promise((res, rej) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => res(req && "result" in req ? req.result : undefined);
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });
    } finally { db.close(); }
  };
  return {
    all: () => run("readonly", (st) => st.getAll()),
    put: (rec) => run("readwrite", (st) => st.put(rec)),
    del: (id) => run("readwrite", (st) => st.delete(id)),
  };
}
export function createSnapMemoryAdapter() {
  const m = new Map();
  return { all: async () => [...m.values()], put: async (r) => { m.set(r.id, r); }, del: async (id) => { m.delete(id); } };
}
let snapAdapter = null;
export function setSnapshotAdapter(a) { snapAdapter = a; }
function sad() { if (!snapAdapter) snapAdapter = createSnapIdbAdapter(); if (!snapAdapter) throw new Error("no-idb"); return snapAdapter; }

export function snapshotScope() { return currentOwner() || DEVICE; }

// Snapshots written before they were separated by account have no owner. Nothing
// attributes them, ever: they stay stored, untouched and hidden from every account.
export async function listSnapshots(owner = snapshotScope()) {
  try {
    const all = await sad().all();
    return all.filter((x) => x && x.owner === owner).sort((a, b) => b.ts - a.ts);
  } catch { return []; }
}
export async function countOrphanSnapshots(owner = snapshotScope()) {
  if (!owner || owner === DEVICE) return 0;
  try {
    const all = await sad().all();
    return all.filter((x) => x && x.id && (!x.owner || x.owner === DEVICE)).length;
  } catch { return 0; }
}
// No claim function for snapshots either: a row without this account's owner is
// not this account's to take. Recovering old rows is a separate decision.
export async function createSnapshot(kind = "auto", owner = snapshotScope()) {
  const text = localStorage.getItem(STATE_KEY);
  const extras = readExtras();
  const sum = text ? summarize(text) : null;
  if (!text || !isMeaningful(sum, extras)) return null;
  try {
    const store = sad();
    const snap = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ts: Date.now(), kind, text, summary: sum, extras, owner };
    await store.put(snap);
    const all = await store.all();
    const mine = all.filter((x) => x && x.owner === owner);
    const keepIds = new Set(prune(mine).map((x) => x.id));
    for (const x of mine) if (!keepIds.has(x.id)) await store.del(x.id);
    return snap;
  } catch { return null; }
}
// Manual "snapshot now" with an honest outcome: "no-data" when there is nothing
// meaningful to save, "storage" when the device refused the write (IndexedDB down
// or full) — the old flow showed "no data yet" for both, hiding real failures.
export async function snapshotNow(kind = "manual", owner = snapshotScope()) {
  let text = null;
  try { text = localStorage.getItem(STATE_KEY); } catch { return { ok: false, reason: "no-data" }; }
  if (!text || !isMeaningful(summarize(text), readExtras())) return { ok: false, reason: "no-data" };
  const snap = await createSnapshot(kind, owner);
  return snap ? { ok: true, snap } : { ok: false, reason: "storage" };
}
export async function autoSnapshotIfDue(owner = snapshotScope()) {
  const list = await listSnapshots(owner);
  const lastAuto = list.find((x) => x.kind === "auto");
  if (shouldSnapshot(lastAuto && lastAuto.ts)) return createSnapshot("auto", owner);
  return null;
}
// Replace the app data with a backup text. Keeps a "before-restore" snapshot so it can be undone.
export async function restoreText(input, extrasArg) {
  const v = validateBackup(input);
  if (!v.ok) return v;
  const { stateText: text, extras: fileExtras } = unwrapBackup(input);
  const extras = extrasArg || fileExtras;
  const current=localStorage.getItem(STATE_KEY);
  if(current&&isMeaningful(summarize(current), readExtras())&&!await createSnapshot("manual"))return {ok:false,error:tx("معرفناش نحفظ نسخة من بياناتك الحالية. الاسترجاع اتوقف من غير تغيير.")};
  const prevState = localStorage.getItem(STATE_KEY);
  const prevExtras = Object.fromEntries(Object.values(EXTRA_KEYS).map((k) => [k, localStorage.getItem(k)]));
  const prevChallenges = Object.fromEntries(Object.values(CHALLENGE_KEYS).map((k) => [k, localStorage.getItem(k)]));
  try {
    localStorage.setItem(STATE_KEY, text);
    for (const [name, key] of Object.entries(EXTRA_KEYS)) if (extras && extras[name] != null) localStorage.setItem(key, JSON.stringify(extras[name]));
    // Older backups carry no challenges section: leave whatever is on the device alone.
    for (const [name, key] of Object.entries(CHALLENGE_KEYS)) if (extras && extras.challenges && extras.challenges[name] != null) localStorage.setItem(key, JSON.stringify(extras.challenges[name]));
  } catch {
    try {
      if (prevState === null) localStorage.removeItem(STATE_KEY); else localStorage.setItem(STATE_KEY, prevState);
      for (const [k, v] of Object.entries(prevExtras)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
      for (const [k, v] of Object.entries(prevChallenges)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
    } catch { /* the before-restore snapshot still holds the old data */ }
    return {ok:false,error:tx("الاسترجاع متحفظش. النسخة الحالية متغيرتش.")};
  }
  return { ok: true };
}
export function downloadCurrent() {
  let state = null;
  try { state = JSON.parse(localStorage.getItem(STATE_KEY) || "null"); } catch { /* keep null */ }
  const x = readExtras();
  // Same shape as the profile export, so either screen can restore it.
  const text = JSON.stringify({ app: "GYMAK", exportedAt: new Date().toISOString(), state: state || {}, measurements: x.measurements ?? null, water: x.water ?? null, challenges: x.challenges ?? null });
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `gymak-backup-${localISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ===== Optional photos + challenges file =====
// The main backup is text; photos are images, so they travel in their own
// optional file. It restores into the account on this device only.
export const MEDIA_VERSION = 1;

export async function buildMediaExport(owner = photoScope()) {
  const photos = await listPhotos(owner);
  const rows = [];
  for (const p of photos) {
    rows.push({ id: p.id, date: p.date, pose: p.pose, createdAt: p.createdAt, dataUrl: await blobToDataUrl(p.blob) });
  }
  return { app: "GYMAK", kind: "media", version: MEDIA_VERSION, exportedAt: new Date().toISOString(), photos: rows, challenges: readChallenges() };
}

export function validateMedia(input) {
  let o;
  try { o = typeof input === "string" ? JSON.parse(input) : input; } catch { return { ok: false, error: tx("الملف مش ملف صور GYMAK.") }; }
  if (!o || o.app !== "GYMAK" || o.kind !== "media") return { ok: false, error: tx("الملف مش ملف صور GYMAK.") };
  const photos = Array.isArray(o.photos) ? o.photos : [];
  const challenges = o.challenges && typeof o.challenges === "object" && !Array.isArray(o.challenges) ? o.challenges : {};
  return { ok: true, photos: photos.length, challenges: Object.keys(challenges).length };
}

export async function importMedia(input, owner = photoScope()) {
  const v = validateMedia(input);
  if (!v.ok) return v;
  const o = typeof input === "string" ? JSON.parse(input) : input;
  let added = 0, skipped = 0;
  const have = new Set((await listPhotos(owner)).map((x) => `${x.date}|${x.pose}|${x.createdAt}`));
  for (const p of Array.isArray(o.photos) ? o.photos : []) {
    try {
      if (!p || typeof p.dataUrl !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ""))) { skipped++; continue; }
      const blob = dataUrlToBlob(p.dataUrl);
      if (!blob.size) { skipped++; continue; }
      const id = typeof p.id === "string" && p.id ? p.id : null;
      // Same id already on this phone: importing the same file twice must not
      // duplicate it. When it belongs to another account, keep that photo and
      // store this account's own copy under a fresh id.
      const existing = id ? await photoOwner(id) : null;
      if (existing && existing === owner) { skipped++; continue; }
      const stamp = Number(p.createdAt) || 0;
      const key = `${p.date}|${p.pose || "front"}|${stamp}`;
      if (stamp && have.has(key)) { skipped++; continue; }
      await addPhoto(blob, { date: p.date, pose: p.pose, owner, id: existing ? null : id, createdAt: stamp || null });
      if (stamp) have.add(key);
      added++;
    } catch { skipped++; }
  }
  let challengeRows = 0;
  for (const [name, key] of Object.entries(CHALLENGE_KEYS)) {
    const val = o.challenges && o.challenges[name];
    if (val == null) continue;
    try { localStorage.setItem(key, JSON.stringify(val)); challengeRows++; } catch { /* skip */ }
  }
  return { ok: true, added, skipped, challenges: challengeRows };
}

export async function downloadMedia(owner = photoScope()) {
  const data = await buildMediaExport(owner);
  const text = JSON.stringify(data);
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `gymak-photos-${localISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { photos: data.photos.length, challenges: Object.keys(data.challenges).length };
}
