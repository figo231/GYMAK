// Per-thread chat drafts that survive closing the page.
// One localStorage entry per account holds every thread, so a sign-out never
// leaks a draft into another account's composer, and the entry stays small.
// The stored nonce is the send idempotency key: restoring it with the text means
// a retry after a reload asks the server for the same message again instead of
// creating a second one.
const KEY = (userId) => `gymak_chat_drafts_v1:${userId}`;

function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function readAll(userId) {
  const ls = store();
  if (!userId || !ls) return {};
  try {
    const raw = ls.getItem(KEY(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(userId, all) {
  const ls = store();
  if (!userId || !ls) return;
  try {
    if (!Object.keys(all).length) ls.removeItem(KEY(userId));
    else ls.setItem(KEY(userId), JSON.stringify(all));
  } catch {
    // Full or blocked storage: a draft is a convenience, never a send.
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The saved draft for one thread, or null. Text and nonce are validated. */
export function readChatDraft(userId, threadId) {
  if (!userId || !threadId) return null;
  const entry = readAll(userId)[threadId];
  if (!entry || typeof entry !== "object") return null;
  const body = typeof entry.body === "string" ? entry.body : "";
  const nonce = typeof entry.nonce === "string" && UUID.test(entry.nonce) ? entry.nonce : null;
  if (!body && !nonce) return null;
  return { body, nonce };
}

/** Keep the text and, when there is one, the pending send nonce. */
export function saveChatDraft(userId, threadId, body, nonce = null) {
  if (!userId || !threadId) return;
  const all = readAll(userId);
  const text = typeof body === "string" ? body : "";
  const key = typeof nonce === "string" && UUID.test(nonce) ? nonce : null;
  if (!text && !key) {
    if (!(threadId in all)) return;
    delete all[threadId];
  } else {
    all[threadId] = { body: text, nonce: key };
  }
  writeAll(userId, all);
}

export function clearChatDraft(userId, threadId) {
  if (!userId || !threadId) return;
  const all = readAll(userId);
  if (!(threadId in all)) return;
  delete all[threadId];
  writeAll(userId, all);
}

/** Every thread with saved text, so the inbox can mark it. Empty text is not a draft. */
export function listChatDrafts(userId) {
  const out = {};
  for (const [threadId, entry] of Object.entries(readAll(userId))) {
    const body = typeof entry?.body === "string" ? entry.body.trim() : "";
    if (body) out[threadId] = body;
  }
  return out;
}
