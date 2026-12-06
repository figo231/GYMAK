import { useMemo, useState } from "react";
import { plateBreakdown, warmupSets } from "../lib/loadTools";
import { tx, txf } from "../lib/i18n/tx";
import { isEn } from "../lib/i18n/lang";

// Plate calculator (barbell lifts only) and warm-up ramp for the weight typed in the log form.
export default function LoadTools({ weight, unit, barbell }) {
  const [open, setOpen] = useState(false);
  const w = Number(String(weight).replace(",", "."));
  const unitKey = unit === "lb" || unit === "رطل" || /lb/i.test(String(unit)) ? "lb" : "kg";
  const plates = useMemo(() => (barbell ? plateBreakdown(w, unitKey) : null), [w, unitKey, barbell]);
  const warm = useMemo(() => warmupSets(w, unitKey, { barbell }), [w, unitKey, barbell]);
  if (!Number.isFinite(w) || w <= 0) return null;
  return (
    <div className="orm load-tools">
      <button type="button" className="orm-head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{barbell ? tx("حاسبة الأطباق وسخّن") : tx("سخّن قبل الوزن ده")}</span>
        <b dir="ltr">{w} {unit}</b>
      </button>
      {open && (
        <div className="orm-body">
          {barbell && plates && !plates.error && (
            <p className="orm-note" dir={isEn() ? "ltr" : "rtl"}>
              {txf("على كل جنب من البار ({0} {1}): ", [plates.bar, unit])}
              <b dir="ltr">{plates.plates.length ? plates.plates.join(" + ") : tx("من غير أطباق")}</b>
              {plates.short > 0 && <> {txf("(أقرب وزن ممكن {0} {1}، ناقص {2})", [plates.achieved, unit, plates.short])}</>}
            </p>
          )}
          {barbell && plates && plates.error === "below_bar" && <p className="orm-note">{txf("الوزن أقل من البار الفاضي ({0} {1}).", [plates.bar, unit])}</p>}
          {warm.length > 0 && (
            <div className="orm-table" role="table">
              {warm.map((r) => (
                <div className="orm-row" role="row" key={r.pct}>
                  <span role="cell" dir="ltr">{r.pct}%</span>
                  <b role="cell" dir="ltr">{r.weight} {unit}</b>
                  <span role="cell" className="orm-reps">× {r.reps} {tx("تكرار")}</span>
                </div>
              ))}
            </div>
          )}
          <p className="orm-note">{tx("أطباق وبار الجيم عندك ممكن تختلف عن المعتاد (بار 20 كجم). دي أرقام استرشادية. نسب التسخين عادة شائعة في الجيم مش نتيجة دراسة، فعدّلها حسب إحساسك.")}</p>
        </div>
      )}
    </div>
  );
}
