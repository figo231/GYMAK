import { useMemo, useState } from "react";
import Store from "../../lib/store/gymakStore";
import { tx, txf } from "../../lib/i18n/tx";
import { isEn } from "../../lib/i18n/lang";
import "./programBuilder.css";

// Build your own program: name, days, and the exercises in each day.
// Nothing here invents training rules; the user picks the days and the
// exercises, and the limits are app defaults so the screen stays usable.
export default function ProgramBuilder({ initial, onClose, onSaved }) {
  const [name, setName] = useState(initial?.name || "");
  const [days, setDays] = useState(() => (initial?.days?.length ? initial.days.map((d) => ({ title: d.title, exerciseIds: [...d.exerciseIds], plan: { ...(d.plan || {}) } })) : [{ title: tx("يوم 1"), exerciseIds: [], plan: {} }]));
  const [pickFor, setPickFor] = useState(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const all = useMemo(() => Store.getExercises(), []);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? all.filter((e) => String(e.name).toLowerCase().includes(s) || String(e.muscleLabel || "").toLowerCase().includes(s)) : all;
    return list.slice(0, 40);
  }, [all, q]);
  const byId = useMemo(() => new Map(all.map((e) => [e.id, e])), [all]);

  function setDayTitle(i, v) { setDays((ds) => ds.map((d, k) => (k === i ? { ...d, title: v } : d))); }
  function planOf(d, id) {
    const ex = byId.get(id);
    const p = d.plan && d.plan[id];
    return { sets: Number(p?.sets) || Number(ex?.sets) || 3, reps: Number(p?.reps) || Number(ex?.reps) || 10 };
  }
  function toggleExercise(i, id) {
    setDays((ds) => ds.map((d, k) => {
      if (k !== i) return d;
      const has = d.exerciseIds.includes(id);
      if (has) {
        const plan = { ...(d.plan || {}) };
        delete plan[id];
        return { ...d, exerciseIds: d.exerciseIds.filter((x) => x !== id), plan };
      }
      // New exercise starts from the library's own sets and reps, and the
      // user can change both right here.
      return { ...d, exerciseIds: [...d.exerciseIds, id], plan: { ...(d.plan || {}), [id]: planOf(d, id) } };
    }));
  }
  function setPlan(i, id, patch) {
    setDays((ds) => ds.map((d, k) => {
      if (k !== i) return d;
      const cur = planOf(d, id);
      const next = { ...cur, ...patch };
      return { ...d, plan: { ...(d.plan || {}), [id]: next } };
    }));
  }
  function moveExercise(i, id, dir) {
    setDays((ds) => ds.map((d, k) => {
      if (k !== i) return d;
      const from = d.exerciseIds.indexOf(id);
      const to = from + dir;
      if (from < 0 || to < 0 || to >= d.exerciseIds.length) return d;
      const ids = [...d.exerciseIds];
      [ids[from], ids[to]] = [ids[to], ids[from]];
      return { ...d, exerciseIds: ids };
    }));
  }
  function planProblem() {
    for (const d of days) for (const id of d.exerciseIds) {
      const p = planOf(d, id);
      if (!(Number.isInteger(p.sets) && p.sets >= 1 && p.sets <= 20)) return tx("عدد المجموعات من 1 لـ 20.");
      if (!(Number.isInteger(p.reps) && p.reps >= 1 && p.reps <= 100)) return tx("عدد العدات من 1 لـ 100. لو التمرين بالوقت اكتب الثواني.");
    }
    return "";
  }
  function addDay() { setDays((ds) => (ds.length >= 7 ? ds : [...ds, { title: txf("يوم {0}", [ds.length + 1]), exerciseIds: [], plan: {} }])); }
  function removeDay(i) { setDays((ds) => (ds.length === 1 ? ds : ds.filter((_, k) => k !== i))); }
  function save() {
    const problem = planProblem();
    if (problem) { setError(problem); return; }
    try {
      const p = Store.saveCustomProgram({ id: initial?.id || null, name, days });
      onSaved(p);
      onClose();
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="report-sheet-backdrop" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="report-sheet glass pb-sheet" role="dialog" aria-modal="true" aria-label={tx("برنامج خاص")}>
        <h3>{initial ? tx("تعديل برنامجك") : tx("اعمل برنامجك")}</h3>
        <p className="report-sheet-hint">{tx("سمّي البرنامج، حدد الأيام، واختار التمارين. لكل تمرين عدد المجموعات والعدات، وتقدر ترتبهم بالأسهم. تقدر تطبّقه زي أي برنامج جاهز.")}</p>
        <label className="pb-label">{tx("اسم البرنامج")}
          <input className="pb-input" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder={tx("مثال: برنامجي 3 أيام")} />
        </label>
        {days.map((d, i) => (
          <div className="pb-day" key={i} data-testid={"pb-day-" + i}>
            <div className="pb-day-head">
              <input className="pb-input" value={d.title} maxLength={40} onChange={(e) => setDayTitle(i, e.target.value)} aria-label={tx("اسم اليوم")} />
              {days.length > 1 && <button type="button" className="pb-x" aria-label={tx("امسح اليوم")} onClick={() => removeDay(i)}>✕</button>}
            </div>
            <div className="pb-chips">
              {d.exerciseIds.map((id, idx) => {
                const p = planOf(d, id);
                return (
                  <div className="pb-ex" key={id}>
                    <b className="pb-ex-name">{byId.get(id)?.name || id}</b>
                    <label className="pb-ex-num">{tx("مجموعات")}
                      <input className="pb-input" type="number" inputMode="numeric" min="1" max="20" step="1" value={p.sets} onChange={(e) => setPlan(i, id, { sets: Number(e.target.value) })} aria-label={txf("مجموعات {0}", [byId.get(id)?.name || id])} />
                    </label>
                    <label className="pb-ex-num">{tx("عدات")}
                      <input className="pb-input" type="number" inputMode="numeric" min="1" max="100" step="1" value={p.reps} onChange={(e) => setPlan(i, id, { reps: Number(e.target.value) })} aria-label={txf("عدات {0}", [byId.get(id)?.name || id])} />
                    </label>
                    <button type="button" className="pb-x" disabled={idx === 0} aria-label={txf("طلّع {0} فوق", [byId.get(id)?.name || id])} onClick={() => moveExercise(i, id, -1)}>↑</button>
                    <button type="button" className="pb-x" disabled={idx === d.exerciseIds.length - 1} aria-label={txf("نزّل {0} تحت", [byId.get(id)?.name || id])} onClick={() => moveExercise(i, id, 1)}>↓</button>
                    <button type="button" className="pb-x" aria-label={txf("امسح {0}", [byId.get(id)?.name || id])} onClick={() => toggleExercise(i, id)}>✕</button>
                  </div>
                );
              })}
              <button type="button" className="chip chip-btn" onClick={() => { setPickFor(pickFor === i ? null : i); setQ(""); }}>
                {pickFor === i ? tx("اقفل القايمة") : tx("+ ضيف تمرين")}
              </button>
            </div>
            {pickFor === i && (
              <div className="pb-picker">
                <input className="pb-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("دور بالاسم أو العضلة")} />
                <div className="pb-picker-list">
                  {shown.map((e) => (
                    <button type="button" key={e.id} className={"pb-pick" + (d.exerciseIds.includes(e.id) ? " on" : "")} onClick={() => toggleExercise(i, e.id)}>
                      <b>{e.name}</b><small>{isEn() ? e.muscle : e.muscleLabel}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        <div className="report-sheet-actions">
          <button type="button" className="btn" onClick={addDay} disabled={days.length >= 7}>{tx("+ ضيف يوم")}</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={!name.trim()}>{initial ? tx("احفظ التعديل") : tx("احفظ البرنامج")}</button>
        </div>
        {error && <p className="pb-error" role="alert">{error}</p>}
        <button type="button" className="pb-cancel" onClick={onClose}>{tx("إلغاء")}</button>
      </div>
    </div>
  );
}
