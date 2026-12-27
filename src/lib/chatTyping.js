// "Typing…" with no new table, no migration and no server deploy.
// Supabase Realtime broadcast carries one flag on a channel per conversation:
// nothing is stored, the payload never carries message text, and a signal that
// stops being renewed goes quiet on its own, so a closed tab can never leave
// someone showing "typing" forever.
import { supabase } from "./supabaseClient";

export const TYPING_TTL_MS = 6000;
export const TYPING_THROTTLE_MS = 2500;

export function typingChannelName(threadId) {
  return threadId ? `chat-typing-${threadId}` : "";
}

/** A signal older than the TTL is stale: the sender renews while they type. */
export function typingFresh(at, now = Date.now(), ttl = TYPING_TTL_MS) {
  const stamp = Number(at);
  if (!Number.isFinite(stamp)) return false;
  const age = now - stamp;
  return age >= 0 && age < ttl;
}

/** One signal per throttle window: typing is a hint, not a keystroke stream. */
export function shouldSendTyping(lastSentAt, now = Date.now(), throttle = TYPING_THROTTLE_MS) {
  const last = Number(lastSentAt);
  if (!Number.isFinite(last)) return true;
  return now - last >= throttle;
}

// The returned handle is the only thing a screen needs to hold: notify() on a
// keystroke, stop() when the thread closes.
export function subscribeTyping(threadId, myId, onTyping, client = supabase) {
  const idle = { notify() {}, stop() {} };
  if (!client || !threadId || !myId) return idle;
  const name = typingChannelName(threadId);
  let timer = null;
  let lastSent = 0;
  let closed = false;
  const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const arm = () => {
    clear();
    timer = setTimeout(() => { timer = null; if (!closed) onTyping(false); }, TYPING_TTL_MS);
  };
  let channel;
  try {
    channel = client.channel(name, { config: { broadcast: { self: false } } });
  } catch {
    return idle;
  }
  channel.on("broadcast", { event: "typing" }, (message) => {
    const payload = message?.payload || {};
    if (!payload.from || payload.from === myId) return;
    if (!typingFresh(payload.at)) return;
    onTyping(true);
    arm();
  });
  try { channel.subscribe(); } catch { return idle; }
  return {
    notify(now = Date.now()) {
      if (closed || !shouldSendTyping(lastSent, now)) return;
      lastSent = now;
      try { channel.send({ type: "broadcast", event: "typing", payload: { from: myId, at: now } }); } catch { /* a lost hint is not an error */ }
    },
    stop() {
      closed = true;
      clear();
      try { client.removeChannel(channel); } catch { /* already gone */ }
    },
  };
}
