import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Store from "../../lib/store/gymakStore";
import { lastDays } from "../../lib/water/water";
import { buildWeekly, headline, weeklyCardData, weeklyReview } from "../../lib/stats/weekly";
import ShareCardSheet from "../Profile/ShareCardSheet";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { fmtLoggedWeight } from "../../lib/stats/format";
import { tx } from "../../lib/i18n/tx";
import { localISO, windowStart } from "../../lib/dateKey";

/* Numbers and signed changes inside an Arabic sentence get their own LTR run,
   so a minus stays on the left of its digits instead of jumping to the end. */
const NUM_PARTS = /([+\-\u2212]?\d[\d.,]*(?:\s?[\u2013-]\s?[+\-\u2212]?\d[\d.,]*)?%?)/g;
function withIsolatedNumbers(text) {
  const parts = String(text == null ? "" : text).split(NUM_PARTS);
  return parts.map((p, i) => (i % 2 ? <n key={i} dir="ltr">{p}</n> : p));
}

export default function WeeklyCard() {
  const [version] = useStoreVersion();
  const [card, setCard] = useState(null);
  const w = useMemo(() => buildWeekly(Store, lastDays(7)), [version]);
  const review = useMemo(() => {
    const latest = typeof Store.getLatestWeight === "function" ? Store.getLatestWeight() : null;
    const cut = windowStart(localISO(), 7);
    const prList = typeof Store.getRecentPRs === "function" ? Store.getRecentPRs(3).filter((p) => p.date >= cut) : [];
    const muscleSets = typeof Store.getMuscleKeySetsInRange === "function" ? Store.getMuscleKeySetsInRange(7) : null;
    return weeklyReview(w, { weightKg: latest?.weight ?? null, prList, muscleSets });
  }, [w]);
  const conv = (x) => Store.toDisplayWeight(x);
  const unit = Store.unitLabel();
  const delta = w.daysDelta === 0 ? "" : (w.daysDelta > 0 ? "▲ " : "▼ ") + Math.abs(w.daysDelta);
  return (
    <div className="glass weekly-card" data-testid="weekly-card">
      <div className="weekly-title">{tx("ملخص أسبوعك")}</div>
      <div className="weekly-head">{headline(w)}</div>
      <div className="weekly-grid">
        <div><b dir="ltr">{w.days}</b><span>{tx("أيام تمرين")} {delta && <bdi dir="ltr">({delta})</bdi>}</span></div>
        <div><b dir="ltr">{w.sets}</b><span>{tx("مجموعة")}</span></div>
        <div><b dir="ltr">{fmtLoggedWeight(w.peakWeight == null ? null : conv(w.peakWeight), unit)}</b><span>{tx("أعلى وزن شلته في مجموعة")}</span></div>
      </div>
      {review.length > 0 && (
        <div className="weekly-review">
          <div className="weekly-review-title">{tx("إيه اللي اتغير وليه")}</div>
          {review.map((r) => (
            <div key={r.key} className={"weekly-review-row " + (r.tone || "")}>
              <b>{withIsolatedNumbers(r.change)}</b>
              <span>{withIsolatedNumbers(r.why)}</span>
            </div>
          ))}
        </div>
      )}
      <p className="weekly-volume-note">{tx("أعلى وزن سجلته في مجموعة واحدة الأسبوع ده، من غير ضربه في التكرارات أو عدد المجموعات. مش وزن جسمك، وتمارين الثواني مش محسوبة.")}</p>
      {w.foodDays != null && <div className="weekly-water">{tx("التزام بالأكل")} {w.foodDays} {tx("من 7 أيام")}</div>}
      {w.weightDiff != null && <div className="weekly-water">{tx("الوزن")} {w.weightDiff > 0 ? tx("زاد") : tx("نزل")} <bdi dir="ltr">{Math.abs(conv(w.weightDiff)).toFixed(1)}</bdi> {unit} {tx("الأسبوع ده")}</div>}
      {w.waterAvg > 0 && <div className="weekly-water">{tx("متوسط المياه")} {Math.round(w.waterAvg / 100) / 10} {tx("لتر/يوم · هدفك اتحقق")} {w.waterGoalDays} {tx("من 7 أيام")}</div>}
      {w.empty && <Link to="/" className="btn" style={{ marginTop: 10, display: "block", textAlign: "center" }}>{tx("شوف خطة النهارده")}</Link>}
      {!w.empty && (
        <button type="button" className="btn" style={{ width: "100%", marginTop: 10 }} onClick={() => setCard(weeklyCardData(w, unit, conv))}>{tx("شارك أسبوعك")}</button>
      )}
      {card && <ShareCardSheet data={card} name={Store.getProfile().name} onClose={() => setCard(null)} />}
    </div>
  );
}
