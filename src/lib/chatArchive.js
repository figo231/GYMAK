// Archived conversations, kept on this device only.
// Archiving is a view, not a deletion: the thread, its messages, its unread
// count and the other side's copy stay exactly as they were, and nothing is
// sent to the server. One entry per account, so signing out never shows
// another account's archive, and the list is capped so it stays small.
const KEY = (userId) => `gymak_chat_archived_v1:${userId}`;
export const ARCHIVE_LIMIT = 200;
const ID_MAX = 80;

function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function cleanId(value) {
  return typeof value === "string" && value.length && value.length <= ID_MAX ? value : null;
}

function readAll(userId) {
  const ls = store();
  if (!userId || !ls) return [];
  try {
    const raw = ls.getItem(KEY(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => cleanId(id));
  } catch {
    return [];
  }
}

function writeAll(userId, ids) {
  const ls = store();
  if (!userId || !ls) return;
  try {
    if (!ids.length) ls.removeItem(KEY(userId));
    else ls.setItem(KEY(userId), JSON.stringify(ids));
  } catch {
    // Full or blocked storage: the archive is a view, never a send.
  }
}

/** Every archived thread id for this account, newest archive first. */
export function listArchived(userId) {
  return readAll(userId);
}

export function isArchived(userId, threadId) {
  const id = cleanId(threadId);
  return !!id && readAll(userId).includes(id);
}

/** Archive or unarchive one thread; returns the new list. */
export function setArchived(userId, threadId, on) {
  if (!userId) return [];
  const id = cleanId(threadId);
  if (!id) return readAll(userId);
  const rest = readAll(userId).filter((x) => x !== id);
  const next = on ? [id, ...rest].slice(0, ARCHIVE_LIMIT) : rest;
  writeAll(userId, next);
  return next;
}

/** Unarchive everything, for the "show all" action. */
export function clearArchived(userId) {
  writeAll(userId, []);
  return [];
}
