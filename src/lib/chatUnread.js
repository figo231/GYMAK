// Total unread for the دردشة tab badge.
//
// One shared counter for the whole app: every open page that shows the bottom
// nav asks for it, but only one inbox read and one realtime channel run at a
// time. The number is the sum of the per-conversation unread counts the inbox
// RPC already returns, so the badge never invents a second source of truth and
// no new server work is needed.
import { fetchChatInbox, subscribeChat } from "./privateChat";

let count = 0;
let inflight = 0;
let refs = 0;
let bound = false;
let offRealtime = null;
let timer = null;
const listeners = new Set();

function notify() {
  for (const fn of [...listeners]) {
    try { fn(count); } catch { /* one bad listener must not stop the badge */ }
  }
}

function publish(next) {
  const value = Math.max(0, Number(next) || 0);
  if (value === count) return;
  count = value;
  notify();
}

export function chatUnreadCount() {
  return count;
}

export function subscribeChatUnread(fn) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Re-read the inbox and publish the summed unread count. Never throws. */
export async function refreshChatUnread(client) {
  const n = ++inflight;
  try {
    const rows = await fetchChatInbox(null, client, "");
    if (n !== inflight) return count;
    publish((rows || []).reduce((sum, row) => sum + (Number(row?.unread) || 0), 0));
    return count;
  } catch {
    // Signed out, no chat consent yet, or offline: keep the last known number.
    return count;
  }
}

/** Coalesce bursts of realtime events and focus changes into one read. */
export function scheduleChatUnread(delay = 400) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; refreshChatUnread(); }, Math.max(0, delay));
}

function onFocus() {
  if (typeof document !== "undefined" && document.hidden) return;
  scheduleChatUnread(0);
}

/** Start the shared watcher; the returned function stops this caller's interest. */
export function startChatUnread() {
  refs += 1;
  if (bound) return;
  bound = true;
  refreshChatUnread();
  offRealtime = subscribeChat(null, () => scheduleChatUnread());
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onFocus);
  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
  }
}

export function stopChatUnread() {
  refs = Math.max(0, refs - 1);
  if (refs || !bound) return;
  bound = false;
  if (timer) { clearTimeout(timer); timer = null; }
  try { offRealtime?.(); } catch { /* channel already gone */ }
  offRealtime = null;
  if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onFocus);
  if (typeof window !== "undefined") {
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("online", onFocus);
  }
}

/** Account changes must not leave another account's count on the badge. */
export function resetChatUnread() {
  inflight += 1;
  publish(0);
}
