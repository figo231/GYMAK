import { tx } from "./i18n/tx";
// One-rep-max estimates and working-weight suggestions. All weights in kg.
// Epley is used up to 10 reps, Brzycki above, both are rough beyond 12 reps.
export function estimate1RM(weight, reps) {
  const w = Number(weight), r = Math.floor(Number(reps));
  if (!(w > 0) || !(r >= 1) || r > 30) return null;
  if (r === 1) return w;
  const v = r <= 10 ? w * (1 + r / 30) : w * (36 / (37 - r));
  return Math.round(v * 10) / 10;
}

export const ZONES = [
  { pct: 95, reps: "2", goal: tx("قوة قصوى") },
  { pct: 90, reps: "3-4", goal: tx("قوة") },
  { pct: 85, reps: "5-6", goal: tx("قوة") },
  { pct: 80, reps: "7-8", goal: tx("قوة وعضل") },
  { pct: 75, reps: "9-10", goal: tx("تضخيم") },
  { pct: 70, reps: "11-12", goal: tx("تضخيم") },
  { pct: 65, reps: "13-15", goal: tx("تحمل عضلي") },
  { pct: 60, reps: "15-20", goal: tx("تحمل عضلي") },
];

// Round to the nearest plate step (2.5 kg by default, never below one step).
export function roundToStep(kg, step = 2.5) {
  if (!(kg > 0)) return 0;
  return Math.max(step, Math.round(kg / step) * step);
}

export function workingWeights(oneRm, step = 2.5) {
  if (!(oneRm > 0)) return [];
  return ZONES.map((z) => ({ ...z, kg: roundToStep(oneRm * z.pct / 100, step) }));
}

// Heaviest weight per exercise from the logs, with the estimated 1RM of that set.
// Weightless entries and timed exercises (isTimed) are skipped. Ties keep the earlier date.
export function personalRecords(exerciseLogs, nameOf, isTimed = () => false) {
  const rows = [];
  for (const id of Object.keys(exerciseLogs || {})) {
    if (isTimed(id)) continue;
    let best = null;
    for (const l of exerciseLogs[id] || []) {
      const w = Number(l.weight);
      if (!(w > 0)) continue;
      if (!best || w > best.weight) best = { exerciseId: id, weight: w, reps: Number(l.reps) || 1, date: l.date };
    }
    if (best) rows.push({ ...best, name: nameOf(id), e1rm: estimate1RM(best.weight, best.reps) });
  }
  return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

// ----- plates -----
export const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const PLATES_LB = [45, 35, 25, 10, 5, 2.5];
// Plates for ONE side of the bar. Everything is in the unit the user trains in (kg or lb).
// Greedy from the heaviest plate. `achieved` is what the bar really weighs; `short` is what could not be loaded.
export function plateBreakdown(target, bar, plates = PLATES_KG) {
  const t = Number(target), b = Number(bar);
  if (!(t > 0) || !(b > 0) || !Array.isArray(plates) || !plates.length) return null;
  if (t < b) return { tooLight: true, perSide: [], achieved: b, short: 0, bar: b };
  const list = [...plates].filter((p) => p > 0).sort((x, y) => y - x);
  let left = Math.round(((t - b) / 2) * 1000) / 1000;
  const perSide = [];
  for (const p of list) {
    const n = Math.floor(left / p + 1e-9);
    if (n > 0) { perSide.push({ plate: p, count: n }); left = Math.round((left - n * p) * 1000) / 1000; }
  }
  const loaded = perSide.reduce((s, x) => s + x.plate * x.count, 0);
  const achieved = Math.round((b + loaded * 2) * 100) / 100;
  return { tooLight: false, perSide, achieved, short: Math.round((t - achieved) * 100) / 100, bar: b };
}

// ----- warm-up ladder -----
// Four ramp sets up to a working weight. Sets that would not be heavier than the previous one are dropped.
export function warmupLadder(working, step = 2.5, bar = 0) {
  const w = Number(working);
  if (!(w > 0)) return [];
  const plan = [{ pct: 40, reps: 8 }, { pct: 60, reps: 5 }, { pct: 75, reps: 3 }, { pct: 90, reps: 1 }];
  const out = [];
  let prev = 0;
  for (const s of plan) {
    let kg = roundToStep(w * s.pct / 100, step);
    if (bar > 0 && kg < bar) kg = bar;
    if (kg >= w || kg <= prev) continue;
    out.push({ ...s, kg });
    prev = kg;
  }
  return out;
}

// ----- weight for a chosen rep count, from an estimated 1RM (inverse of estimate1RM) -----
export function repMaxTable(oneRm, step = 2.5, maxReps = 12) {
  if (!(oneRm > 0)) return [];
  const rows = [];
  for (let r = 1; r <= maxReps; r++) {
    const raw = r === 1 ? oneRm : r <= 10 ? oneRm / (1 + r / 30) : oneRm * (37 - r) / 36;
    rows.push({ reps: r, kg: roundToStep(raw, step) });
  }
  return rows;
}

// A record counts as new for a week.
export function isFreshRecord(isoDate, now = new Date()) {
  const d = new Date(String(isoDate) + "T12:00:00");
  if (Number.isNaN(d.getTime())) return false;
  const days = (now.getTime() - d.getTime()) / 86400000;
  return days >= -1 && days <= 7;
}
