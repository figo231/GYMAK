// The day-two nudge for someone who set up a plan and did not come back.
//
// It is one notification, scheduled on the device the moment the plan is ready:
// tomorrow at the same hour the app uses for its other reminders (19:00 by
// default). It is cancelled as soon as the person trains, and it never fires
// after its own moment has passed. On the web there is no local scheduling, so
// the home card (Dashboard) is the equivalent there.
export const FIRST_RUN_NUDGE_ID = 4130;

export function nudgeKey(owner) {
  if (!owner) throw Error("sign_in_required");
  return "gymak_first_nudge_v1:" + owner;
}

/** When the nudge is due (ISO string) or null. */
export function loadNudgeAt(owner, storage = localStorage) {
  if (!owner) return null;
  try {
    const raw = storage.getItem(nudgeKey(owner));
    if (!raw) return null;
    const at = new Date(raw);
    return Number.isFinite(at.getTime()) ? at.toISOString() : null;
  } catch { return null; }
}

export function saveNudgeAt(owner, at, storage = localStorage) {
  if (!owner) return false;
  try { storage.setItem(nudgeKey(owner), new Date(at).toISOString()); return true; } catch { return false; }
}

export function clearNudgeAt(owner, storage = localStorage) {
  if (!owner) return false;
  try { storage.removeItem(nudgeKey(owner)); return true; } catch { return false; }
}

/** Tomorrow at `time` local, counted from `now`. */
export function nextNudgeAt(now = new Date(), time = "19:00") {
  const [h, m] = (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)) ? String(time) : "19:00").split(":").map(Number);
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, m, 0, 0);
  return at;
}

/**
 * The notification to schedule, or null when it should not exist any more:
 * the person trained, the moment already passed, or there is no due time.
 */
export function firstRunNudge({ dueAt, now = new Date(), lang = "ar", trainedToday = false } = {}) {
  if (trainedToday) return null;
  if (!dueAt) return null;
  const at = new Date(dueAt);
  if (!Number.isFinite(at.getTime())) return null;
  if (at <= now) return null;
  return {
    id: FIRST_RUN_NUDGE_ID,
    at,
    title: "GYMAK",
    body: lang === "en"
      ? "Your program is waiting. Open GYMAK and start your first workout: 20 minutes is enough."
      : "برنامجك مستنيك. افتح GYMAK وابدأ أول تمرين: 20 دقيقة تكفي.",
  };
}
