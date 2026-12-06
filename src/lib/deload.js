import { localISO, shiftISO } from "./dateKey";

// A deload week is a deliberately lighter week: the same exercises, about 40%
// fewer sets, then back to where the user was. It is only ever offered when a
// lift stalls, never applied on its own, and it ends by itself after seven days.
// The evidence is expert consensus (Bell et al. 2023,
// https://pubmed.ncbi.nlm.nih.gov/37730925/), which calls deloading
// under-researched, so the copy says that instead of promising a result.
export const DELOAD_RATIO = 0.6; // 0.6 of the sets is about 40% less volume
export const DELOAD_DAYS = 7;

// One exercise's sets in a deload week. Never zero, never more than it was.
export function deloadSets(sets) {
  const n = Number(sets);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.max(1, Math.round(n * DELOAD_RATIO));
}

export function deloadExercises(exercises) {
  return (exercises || []).map((e) => ({ ...e, sets: deloadSets(e.sets) }));
}

export function totalSets(exercises) {
  return (exercises || []).reduce((n, e) => n + (Number(e.sets) || 0), 0);
}

// How much less volume a day carries in a deload week, for the label.
export function deloadVolume(exercises) {
  const before = totalSets(exercises);
  const after = totalSets(deloadExercises(exercises));
  const percentLess = before > 0 ? Math.round((100 * (before - after)) / before) : 0;
  return { before, after, percentLess };
}

const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v));
const dayNumber = (iso) => Date.parse(iso + "T00:00:00");

// The stored window is {start, end}. Active on start and through the day before
// end, so a seven-day week started on the 1st covers the 1st to the 7th.
export function activeDeload(state, todayISO = localISO()) {
  const start = state && state.start;
  const end = state && state.end;
  if (!isDay(start) || !isDay(end)) return null;
  if (!isDay(todayISO) || todayISO < start || todayISO >= end) return null;
  const daysLeft = Math.max(1, Math.round((dayNumber(end) - dayNumber(todayISO)) / 86400000));
  return { start, end, daysLeft };
}

export function newDeload(startISO = localISO()) {
  if (!isDay(startISO)) return null;
  return { start: startISO, end: shiftISO(startISO, DELOAD_DAYS) };
}
