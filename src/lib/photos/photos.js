import { tx } from "../i18n/tx";
import { currentOwner, DEVICE } from "../localOwner";
/* Progress photos: stored ONLY on this device (IndexedDB). Never uploaded, never synced, never shared with a coach.
   Every record carries the account it belongs to, so two accounts on one phone never see each other's photos.
   Photos saved before this separation existed keep their bytes and stay hidden from every account: nothing is
   ever attributed automatically. Only an explicit "these are mine" while signed in binds them to an account. */
const DB = "gymak_photos_v1", STORE = "photos";
// Nothing writes an owner onto an old row automatically; the marker only records
// that the device was checked once, so the check is not repeated.
const MIGRATED = "gymak_photos_owner_migrated_v1";
// Resolved per call. As a module-level constant the labels were fixed in Arabic at
// import time, before the English dictionary could load.
export function poses() { return [["front", tx("من الأمام")], ["side", tx("من الجنب")], ["back", tx("من الضهر")]]; }
export const MAX_PHOTOS = 200;

/** The account whose photos this device should show right now. */
export function photoScope() {
  return currentOwner() || DEVICE;
}

export function createIdbAdapter(idb = typeof indexedDB !== "undefined" ? indexedDB : null) {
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
    all: () => run("readonly", (s) => s.getAll()),
    put: (rec) => run("readwrite", (s) => s.put(rec)),
    del: (id) => run("readwrite", (s) => s.delete(id)),
  };
}

export function createMemoryAdapter() {
  const m = new Map();
  return { all: async () => [...m.values()], put: async (r) => { m.set(r.id, r); }, del: async (id) => { m.delete(id); } };
}

let adapter = null;
export function setAdapter(a) { adapter = a; }
function ad() { if (!adapter) adapter = createIdbAdapter(); if(!adapter)throw Error("persistent_storage_required");return adapter; }

// Rows written before photos were separated by account have no owner. They are
// never attributed here: the check only records that it ran.
async function ensureMigrated() {
  try {
    if (typeof localStorage !== "undefined" && localStorage.getItem(MIGRATED)) return;
    await ad().all();
    if (typeof localStorage !== "undefined") localStorage.setItem(MIGRATED, "checked");
  } catch { /* storage unavailable: nothing to do, nothing is written */ }
}

export function newId() { return `ph_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`; }
export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Newest first. Only the current account's photos. */
export async function listPhotos(owner = photoScope()) {
  await ensureMigrated();
  const rows = await ad().all();
  return rows
    .filter((r) => r && r.id && r.blob && r.owner === owner)
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export async function addPhoto(blob, { date = todayKey(), pose = "front", owner = photoScope(), id = null, createdAt = null } = {}) {
  if (!blob || !blob.size) throw new Error("empty-photo");
  if (!poses().some(([k]) => k === pose)) pose = "front";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = todayKey();
  const existing = await ad().all();
  if (existing.some((r) => r && r.id === id && id)) throw new Error("photo_exists");
  if (existing.filter((r) => r && r.owner === owner).length >= MAX_PHOTOS) throw new Error("photo-limit");
  const rec = { id: id || newId(), date, pose, blob, createdAt: Number(createdAt) || Date.now(), owner };
  await ad().put(rec);
  return rec;
}

/** Deletes one photo, but only one that belongs to the account on this device. */
export async function deletePhoto(id, owner = photoScope()) {
  const rows = await ad().all();
  const rec = rows.find((r) => r && r.id === id);
  if (!rec || rec.owner !== owner) throw new Error("photo_not_yours");
  await ad().del(id);
}

/** Which account a stored photo belongs to (null when the row has no owner). */
export async function photoOwner(id) {
  try {
    const rows = await ad().all();
    const rec = rows.find((r) => r && r.id === id);
    return rec ? rec.owner || null : null;
  } catch { return null; }
}

/** Photos left from before this account (device scope or no owner at all). */
export async function countOrphanPhotos(owner = photoScope()) {
  if (owner === DEVICE) return 0;
  try {
    const rows = await ad().all();
    return rows.filter((r) => r && r.id && r.blob && (!r.owner || r.owner === DEVICE)).length;
  } catch { return 0; }
}

// There is deliberately no claim function here: a signed-in account cannot take
// ownership of a row that does not name it, because being signed in proves who
// you are now, not who owned those photos. Recovering such rows is a separate
// decision, not a button; until then they stay stored, untouched and invisible.

/** Training reset for one account: only that account's photos go. */
export async function clearPhotos(owner = photoScope()) {
  const rows = await ad().all();
  const mine = rows.filter((r) => r && r.id && r.owner === owner);
  for (const r of mine) await ad().del(r.id);
  return mine.length;
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    try {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(r.error || new Error("photo_read_failed"));
      r.readAsDataURL(blob);
    } catch (e) { reject(e); }
  });
}

export function dataUrlToBlob(dataUrl) {
  const m = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(String(dataUrl || ""));
  if (!m) throw new Error("photo_data_invalid");
  const type = m[1] || "image/jpeg";
  const raw = m[3] || "";
  const bin = m[2] ? atob(raw) : decodeURIComponent(raw);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Oldest and newest photo of the same pose (falls back to any pose). Null with fewer than 2 photos. */
export function compareSet(photos, pose = null) {
  const pool = pose ? photos.filter((p) => p.pose === pose) : photos;
  if (pool.length < 2) return null;
  return { before: pool[pool.length - 1], after: pool[0] };
}
