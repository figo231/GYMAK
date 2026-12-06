// Plate maths and warm-up sets. Pure arithmetic, no medical claims.
// Bar and plate sets are the common gym standards: 20 kg bar with 25/20/15/10/5/2.5/1.25 kg plates, or
// 45 lb bar with 45/35/25/10/5/2.5 lb plates. Gyms differ, so the result is a guide and the screen says so.
export const KG = { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], step: 2.5 };
export const LB = { bar: 45, plates: [45, 35, 25, 10, 5, 2.5], step: 5 };
const setFor = (unit) => (unit === "lb" ? LB : KG);
const r2 = (n) => Math.round(n * 100) / 100;

/** Plates per side to reach `target`, using the biggest plates first. */
export function plateBreakdown(target, unit = "kg", bar) {
  const S = setFor(unit), b = Number.isFinite(bar) ? bar : S.bar, t = Number(target);
  if (!Number.isFinite(t) || t <= 0 || t > 1000) return { error: "invalid" };
  if (t < b) return { error: "below_bar", bar: b };
  let left = r2((t - b) / 2);
  const plates = [];
  for (const p of S.plates) { while (left + 1e-9 >= p) { plates.push(p); left = r2(left - p); } }
  return { bar: b, plates, perSide: r2((t - b) / 2 - left), achieved: r2(b + 2 * ((t - b) / 2 - left)), short: r2(left * 2) };
}

/** Warm-up ramp toward a working weight: 50% x8, 70% x5, 85% x3, then the working sets. */
export const WARMUP_STEPS = [{ pct: 50, reps: 8 }, { pct: 70, reps: 5 }, { pct: 85, reps: 3 }];
export function warmupSets(working, unit = "kg", { barbell = false } = {}) {
  const w = Number(working), S = setFor(unit);
  if (!Number.isFinite(w) || w <= 0 || w > 1000) return [];
  const floor = barbell ? S.bar : 0, out = [];
  for (const s of WARMUP_STEPS) {
    let x = Math.round((w * s.pct) / 100 / S.step) * S.step;
    if (x < floor) x = floor;
    if (x >= w) continue;
    if (out.length && out[out.length - 1].weight >= x) continue;
    out.push({ weight: r2(x), reps: s.reps, pct: s.pct });
  }
  return out;
}
