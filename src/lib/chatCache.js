// Last page of each thread, kept on this device only.
// Nothing is synced and nothing leaves the phone: the cache exists so a thread
// still opens in a dead zone or on a 2G edge instead of showing an error.
// Keyed by account as well as thread, so signing out never shows another
// account's messages, and capped so storage stays small.
const DB = "gymak_chat_cache_v1";
const STORE = "threads";
export const CACHE_ROWS = 50;
const FIELDS = ["id", "seq", "conversation_id", "author_id", "body", "created_at", "edited_at", "revision", "photo_id", "reply_to"];

export function cacheKey(userId, threadId) {
  return userId && threadId ? `${userId}:${threadId}` : "";
}

/** Only the newest rows, only the fields a bubble needs. */
export function trimForCache(rows, limit = CACHE_ROWS) {
  const list = Array.isArray(rows) ? rows.filter((m) => m && typeof m === "object" && m.id) : [];
  const size = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 0;
  const newest = size && list.length > size ? list.slice(list.length - size) : list;
  return newest.map((m) => {
    const out = {};
    for (const f of FIELDS) if (m[f] !== undefined) out[f] = m[f];
    return out;
  });
}

// The store is swappable so tests can prove the isolation rules with a plain
// in-memory map. Production always uses IndexedDB.
let backend = null;
export function __setCacheBackend(next) { backend = next || null; }

function memoryOrIdb() {
  if (backend) return backend;
  return { get: idbGet, put: idbPut, keys: idbKeys, del: idbDelete };
}

function open() {
  return new Promise((resolve, reject) => {
    try {
      const idb = globalThis.indexedDB;
      if (!idb) return reject(new Error("no_indexeddb"));
      const req = idb.open(DB, 1);
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("open_failed"));
    } catch (e) { reject(e); }
  });
}

async function withStore(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error("tx_failed")); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error("tx_aborted")); };
  });
}

/** Fire-and-forget: a cache write never blocks or fails a screen. */
export async function saveThreadCache(userId, threadId, rows) {
  const key = cacheKey(userId, threadId);
  if (!key) return false;
  const value = trimForCache(rows);
  if (!value.length) return false;
  try {
    const store = memoryOrIdb();
    // Tombstones survive a rewrite: a page that still carries a deleted row
    // cannot bring it back into an offline view.
    const prev = await store.get(key);
    const deleted = Array.isArray(prev?.deleted) ? prev.deleted : [];
    const clean = deleted.length ? value.filter((m) => !deleted.includes(m.id)) : value;
    await store.put(key, { rows: clean, deleted, saved_at: new Date().toISOString() });
    return true;
  } catch { return false; }
}

/** A message deleted for both sides never comes back from this device again. */
export async function markDeletedForAll(userId, threadId, ids) {
  const key = cacheKey(userId, threadId);
  const list = (Array.isArray(ids) ? ids : [ids]).filter((id) => typeof id === "string" && id);
  if (!key || !list.length) return false;
  try {
    const store = memoryOrIdb();
    const prev = await store.get(key);
    const deleted = [...new Set([...(Array.isArray(prev?.deleted) ? prev.deleted : []), ...list])];
    const rows = (Array.isArray(prev?.rows) ? prev.rows : []).filter((m) => !deleted.includes(m.id));
    await store.put(key, { rows, deleted, saved_at: prev?.saved_at || new Date().toISOString() });
    return true;
  } catch { return false; }
}

/** Drop every cached thread that does not belong to this account. */
export async function purgeThreadCacheExcept(userId) {
  const prefix = userId ? `${userId}:` : null;
  try {
    const store = memoryOrIdb();
    const keys = (await store.keys()) || [];
    const stale = keys.filter((k) => typeof k === "string" && (!prefix || !k.startsWith(prefix)));
    for (const k of stale) await store.del(k);
    return stale.length;
  } catch { return 0; }
}

/** The cached page for one thread, newest last, or [] when there is none. */
export async function readThreadCache(userId, threadId) {
  const key = cacheKey(userId, threadId);
  if (!key) return [];
  try {
    const entry = await memoryOrIdb().get(key);
    const rows = Array.isArray(entry?.rows) ? entry.rows : [];
    const deleted = Array.isArray(entry?.deleted) ? entry.deleted : [];
    return rows.filter((m) => m && m.id && !deleted.includes(m.id));
  } catch { return []; }
}

/** Drop every cached thread for one account. */
export async function clearThreadCache(userId) {
  if (!userId) { await purgeThreadCacheExcept(null); return true; }
  try {
    const store = memoryOrIdb();
    const keys = (await store.keys()) || [];
    const mine = keys.filter((k) => typeof k === "string" && k.startsWith(`${userId}:`));
    for (const k of mine) await store.del(k);
    return true;
  } catch { return false; }
}

function idbGet(key) { return withStore("readonly", (store) => store.get(key)); }
function idbPut(key, value) { return withStore("readwrite", (store) => store.put(value, key)); }
function idbKeys() { return withStore("readonly", (store) => store.getAllKeys()); }
function idbDelete(key) { return withStore("readwrite", (store) => store.delete(key)); }
