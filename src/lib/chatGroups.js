// Display-only grouping for the thread.
//
// Photos that arrive together read as one swipe row instead of a stack of
// bubbles, and the last bubble of a sender's run is the one that carries the
// time. Both are presentation rules: no message is merged, reordered or lost,
// and every message keeps its own id for reply, copy and jump.
const PHOTO_WINDOW_MS = 3 * 60 * 1000;

const time = (value) => {
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
};

/** True when a message is a photo with no text of its own worth showing. */
export function isPhotoMessage(message) {
  return !!message?.photo_id;
}

/**
 * Turn a merged item list into the list the thread renders:
 *   { kind: "message" | "care" | "photos", ... , last: bool }
 * Consecutive photo messages from one author on one day, close in time, become
 * one "photos" item carrying every message in order.
 */
export function groupThreadItems(items) {
  const out = [];
  for (const item of items || []) {
    if (item.kind === "message" && isPhotoMessage(item.message)) {
      const previous = out[out.length - 1];
      const sameRun = previous
        && previous.kind === "photos"
        && previous.messages[0].author_id === item.message.author_id
        && previous.day === dayOf(item.message.created_at)
        && time(item.message.created_at) - time(previous.messages[previous.messages.length - 1].created_at) <= PHOTO_WINDOW_MS;
      if (sameRun) {
        previous.messages.push(item.message);
        previous.at = item.message.created_at;
        continue;
      }
      out.push({ kind: "photos", messages: [item.message], at: item.message.created_at, day: dayOf(item.message.created_at) });
      continue;
    }
    out.push({ ...item, at: item.kind === "message" ? item.message.created_at : item.event.at });
  }
  // The last bubble of each sender run carries the time; the rest reveal it on tap.
  for (let i = 0; i < out.length; i += 1) {
    const current = out[i];
    if (current.kind === "care") continue;
    const next = out[i + 1];
    const authorOf = (entry) => (entry.kind === "photos" ? entry.messages[0].author_id : entry.message.author_id);
    const sameSenderNext = next && next.kind !== "care" && authorOf(next) === authorOf(current);
    const sameDayNext = sameSenderNext && dayOf(next.at) === dayOf(current.at);
    out[i] = { ...current, last: !sameDayNext };
  }
  return out;
}

function dayOf(value) {
  try {
    return new Date(value).toDateString();
  } catch {
    return "";
  }
}

// Only the newest slice of a long thread is on screen. Older items stay in
// memory and are revealed a page at a time, so a months-old coaching thread
// keeps the same DOM size as a short one on a cheap phone.
export function threadWindow(items, cap) {
  const list = Array.isArray(items) ? items : [];
  const size = Number.isFinite(cap) && cap > 0 ? Math.floor(cap) : 0;
  return size && list.length > size ? list.slice(list.length - size) : list;
}

// Where the unread part of a thread starts: the first rendered item whose
// highest sequence is past the reader's own last-read position. -1 when the
// thread is fully read or the position is unknown.
export function newMessagesIndex(items, readSeq) {
  const list = Array.isArray(items) ? items : [];
  const read = Number(readSeq);
  if (!Number.isFinite(read) || read <= 0) return -1;
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    const seqs = item?.kind === "photos"
      ? (item.messages || []).map((m) => Number(m.seq))
      : item?.message ? [Number(item.message.seq)] : [];
    if (seqs.some((seq) => Number.isFinite(seq) && seq > read)) return i;
  }
  return -1;
}
