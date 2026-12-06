// Pure helpers for the Food page.
export function remaining(target, eaten) {
  if (!target) return null;
  return Math.round(target - (eaten || 0));
}
export function pct(eaten, target) {
  if (!target || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((eaten || 0) / target) * 100)));
}
export function macroSplit(day) {
  const p = Number(day?.totalProtein) || 0, c = Number(day?.totalCarbs) || 0, f = Number(day?.totalFat) || 0;
  return { p, c, f };
}

// Recent foods: a convenience list, not advice. Items from the last `days` days,
// de-duplicated by name (same name and grams), most often logged first, then newest.
// Today's items are kept, so a repeat of the same meal is one tap.
export function recentFoods(foodLog, today, { days = 14, limit = 8 } = {}) {
  const t = new Date(today + "T00:00:00Z").getTime();
  const map = new Map();
  for (const d of foodLog || []) {
    const age = (t - new Date(d.date + "T00:00:00Z").getTime()) / 86400000;
    if (!(age >= 0 && age < days)) continue;
    for (const it of d.items || []) {
      if (!it || !it.name || !(it.kcal >= 0)) continue;
      const key = it.name + "|" + (it.grams ?? "");
      const e = map.get(key) || { item: it, count: 0, last: d.date };
      e.count += 1;
      if (d.date >= e.last) { e.last = d.date; e.item = it; }
      map.set(key, e);
    }
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0))
    .slice(0, limit)
    .map((e) => ({ ...e.item }));
}
