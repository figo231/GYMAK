/* First run used to show three things at once: the device-data transfer screen,
   the notification ask and the starter-program question. They are a sequence,
   not a stack, so they take turns through this queue.

   Order: import, then the three-question setup (which produces the plan), then
   the four-screen tour, then the notification ask. A later step can never take
   the screen from an earlier one; it waits for the release and tries again.
   Only one holder at a time, and a holder that unmounts releases. */

const ORDER = ["import", "setup", "tour", "notify"];
let holder = null;
// A step that has had its answer (or decided it has nothing to ask) is done, and
// the step behind it may go ahead.
const done = new Set();
const listeners = new Set();

function emit() {
  for (const fn of [...listeners]) {
    try { fn(holder); } catch { /* a listener must not break the queue */ }
  }
}

export function firstRunHolder() {
  return holder;
}

export function canTakeFirstRun(name) {
  const idx = ORDER.indexOf(name);
  for (let i = 0; i < idx; i++) if (!done.has(ORDER[i])) return false;
  if (!holder) return true;
  // An earlier step may take the screen from a later one; never the other way.
  return ORDER.indexOf(holder) > idx;
}

export function takeFirstRun(name) {
  if (!canTakeFirstRun(name)) return false;
  holder = name;
  emit();
  return true;
}

export function markFirstRunDone(name) {
  done.add(name);
  if (holder === name) holder = null;
  emit();
}

export function releaseFirstRun(name) {
  if (holder !== name) return;
  holder = null;
  emit();
}

export function subscribeFirstRun(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Test helper: nothing in the app calls this.
export function resetFirstRunQueue() {
  holder = null;
  done.clear();
  emit();
}
