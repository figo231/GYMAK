// A coach's own program is built on the coach's device, so its id means
// nothing on the trainee's phone. The coach's app therefore sends a copy of the
// program in the assignment row (migration 0076) and the trainee's app imports
// that copy. These functions are the one place that decides what a copy may
// contain, so what gets sent is exactly what can arrive.

export const SNAPSHOT_MAX_DAYS = 7;
export const SNAPSHOT_MAX_EXERCISES_PER_DAY = 15;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

const clampInt = (v, min, max) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.max(min, Math.min(max, Math.round(n)));
};

/**
 * The part of a program that may travel: its name and its days.
 * Returns null when there is nothing usable to send, so a caller can never
 * write a half-built body and call it success.
 * Limits match the ones the builder and the store already enforce (40-char
 * name and day titles, 7 days, 15 exercises a day, sets 1-20, reps 1-100).
 */
export function programSnapshot(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = String(raw.name ?? "").trim().slice(0, 40);
  if (!name) return null;
  const source = Array.isArray(raw.days) ? raw.days.slice(0, SNAPSHOT_MAX_DAYS) : [];
  const days = [];
  source.forEach((d, i) => {
    const exerciseIds = [];
    const seen = new Set();
    const ids = Array.isArray(d?.exerciseIds) ? d.exerciseIds : [];
    for (const id of ids) {
      if (exerciseIds.length >= SNAPSHOT_MAX_EXERCISES_PER_DAY) break;
      if (typeof id !== "string" || !ID_RE.test(id) || seen.has(id)) continue;
      seen.add(id);
      exerciseIds.push(id);
    }
    if (!exerciseIds.length) return; // a day with nothing in it is not a day
    const plan = {};
    for (const id of exerciseIds) {
      const sets = clampInt(d?.plan?.[id]?.sets, 1, 20);
      const reps = clampInt(d?.plan?.[id]?.reps, 1, 100);
      if (sets && reps) plan[id] = { sets, reps };
    }
    days.push({ title: String(d?.title ?? "").trim().slice(0, 40) || `يوم ${i + 1}`, exerciseIds, plan });
  });
  if (!days.length) return null;
  return { name, days };
}

/**
 * What the trainee can actually keep from a snapshot.
 * Exercises that are not in the trainee's own library are dropped (the store
 * would drop them anyway) and counted, and a day left with nothing in it is
 * dropped and counted too. The counts are what the app tells the trainee;
 * nothing is dropped silently.
 */
export function importPlan(snapshot, knownIds) {
  const body = programSnapshot(snapshot);
  if (!body) return { name: "", days: [], dropped: 0, droppedDays: 0 };
  const known = knownIds instanceof Set ? knownIds : new Set(knownIds || []);
  let dropped = 0;
  let droppedDays = 0;
  const days = [];
  for (const day of body.days) {
    const keep = day.exerciseIds.filter((id) => known.has(id));
    dropped += day.exerciseIds.length - keep.length;
    if (!keep.length) { droppedDays += 1; continue; }
    const plan = {};
    for (const id of keep) if (day.plan[id]) plan[id] = { ...day.plan[id] };
    days.push({ title: day.title, exerciseIds: keep, plan });
  }
  return { name: body.name, days, dropped, droppedDays };
}
