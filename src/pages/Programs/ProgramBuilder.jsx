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
  function toggleExercise(i, id) {
    setDays((ds) => ds.map((d, k) => {
      if (k !== i) return d;
      const has = d.exerciseIds.includes(id);
      return { ...d, exerciseIds: has ? d.exerciseIds.filter((x) => x !== id) : [...d.exerciseIds, id] };
    }));
  }
  function addDay() { setDays((ds) => (ds.length >= 7 ? ds : [...ds, { title: txf("يوم {0}", [ds.length + 1]), exerciseIds: [], plan: {} }])); }
  function removeDay(i) { setDays((ds) => (ds.length === 1 ? ds : ds.filter((_, k) => k !== i))); }
  function save() {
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
        <p className="report-sheet-hint">{tx("سمّي البرنامج، حدد الأيام، واختار التمارين. تقدر تطبّقه زي أي برنامج جاهز.")}</p>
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
              {d.exerciseIds.map((id) => (
                <button type="button" key={id} className="chip chip-btn active" onClick={() => toggleExercise(i, id)}>
                  {byId.get(id)?.name || id} ✕
                </button>
              ))}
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
