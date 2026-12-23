import { localISO, shiftISO } from './dateKey';
export function weekStart(date = localISO()) {
  const d = new Date(`${date}T12:00:00`);
  return shiftISO(date, -((d.getDay() + 1) % 7));
}
export function normalizeCheckIn(value, date = localISO()) {
  const out = { date, week: weekStart(date) };
  for (const [key, min, max] of [['sleep',0,24],['energy',1,5],['hunger',1,5],['adherence',0,100]]) {
    if (value[key] === '' || value[key] == null || !Number.isFinite(Number(value[key])) || Number(value[key]) < min || Number(value[key]) > max) throw Error('راجع القيم قبل الحفظ.');
    out[key] = Number(value[key]);
    if (["energy","hunger"].includes(key) && !Number.isInteger(out[key])) throw Error("اختار درجة من 1 لحد 5.");
  }
  out.note = String(value.note || '').trim().slice(0,400);
  return out;
}
export function checkInText(row) {
  return [`متابعتي الأسبوعية | ${row.date}`,`متوسط النوم: ${row.sleep} ساعة`,`الطاقة: ${row.energy}/5`,`الجوع: ${row.hunger}/5`,`الالتزام بالخطة: ${row.adherence}%`,row.note ? `ملاحظتي: ${row.note}` : ''].filter(Boolean).join('\n');
}

// Sleep trend from the saved weekly check-ins: last `weeks` weeks, oldest first.
// Neutral: it reports what the user entered, no advice and no medical reading.
export function sleepTrend(rows, { weeks = 8 } = {}) {
  const seen = new Map();
  for (const r of rows || []) {
    if (!r || typeof r.week !== 'string') continue;
    const v = Number(r.sleep);
    if (!Number.isFinite(v) || v < 0 || v > 24) continue;
    if (!seen.has(r.week)) seen.set(r.week, v);
  }
  const points = [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-weeks).map(([week, sleep]) => ({ week, sleep }));
  const avg = points.length ? Math.round((points.reduce((a, p) => a + p.sleep, 0) / points.length) * 10) / 10 : null;
  let dir = 'none';
  if (points.length >= 2) {
    const d = Math.round((points.at(-1).sleep - points.at(-2).sleep) * 10) / 10;
    dir = Math.abs(d) < 0.3 ? 'flat' : d > 0 ? 'up' : 'down';
  }
  const scale = Math.max(10, Math.ceil(Math.max(0, ...points.map((p) => p.sleep))));
  return { points, avg, dir, scale };
}
