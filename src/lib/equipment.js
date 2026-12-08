// What the gym actually has. The user says it once, and the ready-made programs
// are built from it: every exercise that needs equipment they do not have is
// swapped for the best same-muscle exercise they can do. Nothing leaves the
// device, and with no equipment picked (null) programs are exactly what they
// always were.
export const BODYWEIGHT = "وزن الجسم";

// The equipment buckets the exercise metadata already uses. "جهاز" is one bucket
// for every machine, so a gym with some machines and not others cannot be
// described more precisely than this.
export const EQUIPMENT_CHOICES = ["بار", "دمبل", "كابل", "جهاز"];

// null means "not picked yet" (no filtering). An array, even an empty one, means
// "this is what I have", so [] is a bodyweight-only gym.
export function normalizeEquipment(list) {
  if (!Array.isArray(list)) return null;
  const kept = EQUIPMENT_CHOICES.filter((c) => list.some((v) => String(v || "").trim() === c));
  return kept;
}

export function equipmentAvailable(ex, equipment) {
  if (!equipment) return true;
  if (!ex || !ex.equipment) return true;
  if (ex.equipment === BODYWEIGHT) return true;
  if (ex.venue === "home") return true;
  return equipment.includes(ex.equipment);
}

function secondaryList(ex) {
  return String((ex && ex.secondary) || "").split(/[،,/]/).map((x) => x.trim()).filter(Boolean);
}

// Swap one day for what the gym can do. Pure: it takes the exercise list and
// returns ids, so the program template stays the single source of truth and
// nothing here reads or writes the store.
// A day that cannot be covered keeps the original exercise and reports it in
// `missing`, so a muscle never silently loses volume without the user seeing it.
export function adaptDay(day, allExercises, equipment) {
  const ids = ((day && day.exerciseIds) || []).slice();
  const plan = { ...((day && day.plan) || {}) };
  if (!equipment || !ids.length) return { title: day && day.title, exerciseIds: ids, plan, swaps: [], missing: [] };
  const byId = new Map();
  for (const ex of allExercises || []) if (ex && ex.id && !byId.has(ex.id)) byId.set(ex.id, ex);
  const used = new Set(ids);
  const swaps = [];
  const missing = [];
  const out = ids.map((id) => {
    const ex = byId.get(id);
    if (!ex || equipmentAvailable(ex, equipment)) return id;
    const sec = secondaryList(ex);
    const family = String(ex.name || "").split(" ")[0];
    const pick = (allExercises || [])
      .filter((o) => o && o.id && o.id !== id && !used.has(o.id) && o.muscle === ex.muscle && equipmentAvailable(o, equipment))
      .map((o) => {
        const overlap = secondaryList(o).filter((x) => sec.includes(x)).length;
        const score = overlap * 3
          + (String(o.name || "").split(" ")[0] === family ? 1 : 0)
          + (o.equipment === equipment[0] ? 0.5 : 0);
        return { o, score };
      })
      .sort((a, b) => b.score - a.score || String(a.o.name).localeCompare(String(b.o.name)))[0];
    if (!pick) {
      missing.push(id);
      return id;
    }
    used.add(pick.o.id);
    if (plan[id]) { plan[pick.o.id] = plan[id]; delete plan[id]; }
    swaps.push({ from: id, to: pick.o.id });
    return pick.o.id;
  });
  return { title: day && day.title, exerciseIds: out, plan, swaps, missing };
}
