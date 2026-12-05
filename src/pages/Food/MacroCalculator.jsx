import { useMemo, useState } from "react";
import Store from "../../lib/store/gymakStore";
import { quickMacros, CALC_GOALS } from "../../lib/macroCalc";
import { tx, txf } from "../../lib/i18n/tx";
import { isEn } from "../../lib/i18n/lang";
import { GOAL_MODE_EN } from "../../lib/i18n/maps";
import "./macroCalc.css";

// A calculator, not a plan: it never changes the account, the target or the food log.
export default function MacroCalculator({ onClose }) {
  const profile = Store.getProfile();
  const latest = Store.getLatestWeight();
  const gender = profile.gender;
  const unit = Store.unitLabel();
  const [weight, setWeight] = useState(latest ? String(Store.toDisplayWeight(latest.weight)) : "");
  const [goal, setGoal] = useState(Store.getGoalMode() || "maintain");
  const goals = CALC_GOALS.filter((g) => !g.only || g.only === gender);
  const r = useMemo(() => quickMacros({ weight: Store.fromDisplayWeight(Number(weight)), goal, gender }), [weight, goal, gender]);
  const label = (g) => (isEn() ? (GOAL_MODE_EN[g.key]?.label || (g.key === "maintain" ? "Maintain" : g.label)) : g.label);

  return (
    <div className="modal-backdrop open" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="edit-sheet mc-sheet" role="dialog" aria-modal="true" aria-label={tx("حاسبة ماكروز سريعة")}>
        <div className="edit-sheet-handle" />
        <h2>{tx("حاسبة ماكروز سريعة")}</h2>
        <p className="notif-note">{tx("اكتب وزنك وهدفك، وهنحسبلك السعرات والبروتين والكارب والدهون. الحاسبة مش بتغيّر بيانات حسابك.")}</p>
        <label className="mc-field">{tx("الوزن")} ({unit})
          <input inputMode="decimal" type="number" min="25" max="250" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} aria-label={tx("الوزن (كجم)")} />
        </label>
        <div className="goal-modes mc-goals" role="group" aria-label={tx("الهدف")}>
          {goals.map((g) => <button key={g.key} type="button" aria-pressed={goal === g.key} className={"goal-chip" + (goal === g.key ? " on" : "")} onClick={() => setGoal(g.key)}>{label(g)}</button>)}
        </div>
        {r.error === "weight" ? (
          <p className="notif-note" role="status">{tx("اكتب وزن بين 25 و250 كجم عشان نحسب.")}</p>
        ) : r.error === "goal" ? (
          <p className="notif-note" role="status">{tx("اختار هدف من اللي فوق.")}</p>
        ) : (
          <>
            <div className="mc-kcal"><b dir="ltr">{r.kcal}</b><span>{tx("سعرة في اليوم")}</span></div>
            <div className="mc-grid">
              <div><b dir="ltr">{r.protein} {tx("جم")}</b><span>{tx("بروتين")} · {r.perKg} {tx("جم/كجم")}</span></div>
              <div><b dir="ltr">{r.carbs} {tx("جم")}</b><span>{tx("كارب")}</span></div>
              <div><b dir="ltr">{r.fat} {tx("جم")}</b><span>{tx("دهون")}</span></div>
            </div>
            <p className="notif-note">{tx("دهون 25% من السعرات والباقي كارب. تقدير عام على وزنك وهدفك، مش قياس حرق فعلي، ومش بديل لخطة مختص.")}</p>
            <p className="notif-note">{tx("لو عندك مرض في الكلى أو حامل أو بترضّع أو تحت 18 سنة، اسأل دكتور قبل ما تمشي على أرقام البروتين دي. الأرقام دي من حاسبة عامة والحد الأدنى للسعرات فيها 1200 للستات و1500 للرجال.")}</p>
            {latest && Math.abs(Store.fromDisplayWeight(Number(weight)) - latest.weight) > 0.05 && (
              <p className="notif-note">{tx("الأرقام دي على الوزن اللي كتبته. هدف اليوم في صفحة الأكل بيتحسب من آخر وزن سجلته.")}</p>
            )}
          </>
        )}
        <div className="edit-sheet-actions"><button type="button" onClick={onClose}>{tx("إغلاق")}</button></div>
      </section>
    </div>
  );
}
