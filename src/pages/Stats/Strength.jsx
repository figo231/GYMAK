import { appLocale } from "../../lib/i18n/locale";
import { useMemo, useState } from "react";
import SectionNav from "../../components/layout/SectionNav";
import Store from "../../lib/store/gymakStore";
import { estimate1RM, workingWeights, plateBreakdown, warmupLadder, repMaxTable, isFreshRecord, PLATES_KG, PLATES_LB } from "../../lib/strength";
import { arNorm, matchesQuery } from "../../lib/exerciseMeta";
import { useToast } from "../../hooks/useToast";
import { repsWord } from "../../lib/repsWord";
import { tx } from "../../lib/i18n/tx";

const arDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(appLocale(), { day: "numeric", month: "long" });

export default function Strength() {
  const [tab, setTab] = useState("pr");
  const [w, setW] = useState("");
  const [r, setR] = useState("");
  const [pw, setPw] = useState("");
  const [bar, setBar] = useState(0);
  const [prQ, setPrQ] = useState("");
  const toast = useToast();
  const records = useMemo(() => Store.getPersonalRecords(), []);
  const unit = Store.unitLabel();
  const kg = Store.fromDisplayWeight(w);
  const one = estimate1RM(kg, r);
  const step = unit === "رطل" || unit === "lb" ? 5 : 2.5;
  const rows = one ? workingWeights(one, Store.fromDisplayWeight(step)) : [];
  const fmt = (v) => Store.toDisplayWeight(v).toLocaleString("en-US", { maximumFractionDigits: 1 });
  const lb = unit === "رطل" || unit === "lb";
  const bars = lb ? [45, 35] : [20, 15];
  const barW = bars.includes(bar) ? bar : bars[0];
  const plates = plateBreakdown(Number(pw), barW, lb ? PLATES_LB : PLATES_KG);
  const warm = one ? warmupLadder(kg, Store.fromDisplayWeight(step)) : [];
  const repRows = one ? repMaxTable(one, Store.fromDisplayWeight(step)) : [];
  const shownRecords = records.filter((p) => !prQ.trim() || matchesQuery(arNorm(p.name), prQ));
  async function share() {
    const lines = records.slice(0, 12).map((p) => `${p.name}: ${fmt(p.weight)} ${unit} × ${p.reps}`);
    const text = `${tx("أرقامي القياسية")} 💪\n${lines.join("\n")}\nGYMAK`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); toast(tx("اتنسخت. الصقها في أي مكان.")); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    toast(tx("المشاركة مش متاحة على الجهاز ده."));
  }
  const useRecord = (p) => { setW(String(Store.toDisplayWeight(p.weight))); setR(String(p.reps)); setTab("calc"); };

  return (
    <div className="wu-page">
      <SectionNav group="train" title={tx("تدريب")} />
      <div className="mp-tabs">
        <button type="button" className={tab === "pr" ? "on" : ""} onClick={() => setTab("pr")}>{tx("أرقامي القياسية")}</button>
        <button type="button" className={tab === "calc" ? "on" : ""} onClick={() => setTab("calc")}>{tx("حاسبة 1RM")}</button>
        <button type="button" className={tab === "plates" ? "on" : ""} onClick={() => setTab("plates")}>{tx("الأقراص")}</button>
      </div>
      {tab === "pr" && (<>
        <p className="mp-note">{tx("أثقل وزن سجلته في كل تمرين. أول ما تكسر رقم، هتظهر لك بطاقة احتفال تلقائيًا. دوس على تمرين تحسب منه أوزان شغلك.")}</p>
        {!records.length && <div className="glass" style={{ padding: 16, textAlign: "center", fontSize: 13, lineHeight: 1.7 }}>{tx("لسه مفيش أوزان متسجلة. سجّل أول تمرين وهتلاقي رقمك هنا.")}</div>}
        {records.length > 6 && <div className="glass search-bar"><input type="search" enterKeyHint="search" aria-label={tx("دور في أرقامك")} placeholder={tx("دور في أرقامك")} value={prQ} onChange={(e) => setPrQ(e.target.value)} /></div>}
        {records.length > 0 && !shownRecords.length && <div className="glass" style={{ padding: 16, textAlign: "center", fontSize: 13 }}>{tx("مفيش تمرين بالاسم ده في أرقامك.")}</div>}
        {shownRecords.map((p) => (
          <button type="button" key={p.exerciseId} className="glass pr-card sr-row" onClick={() => useRecord(p)}>
            <div className="pr-info"><p className="pr-name">{p.name}{isFreshRecord(p.date) && <span className="sr-new">{tx("جديد")}</span>}</p><p className="pr-date">{arDate(p.date)} · {p.reps} {repsWord(p.reps)}</p></div>
            <div className="pr-value"><div className="pr-num"><bdi>{fmt(p.weight)}</bdi> {unit}</div>{p.e1rm ? <div className="pr-old-label">{tx("1RM تقديري")} <bdi>{fmt(p.e1rm)}</bdi></div> : null}</div>
          </button>
        ))}
        {records.length > 0 && <button type="button" className="sr-share" onClick={share}>{tx("شارك أرقامي")}</button>}
      </>)}
      {tab === "calc" && (<>
        <p className="mp-note">{tx("دخّل وزن وعدّاته من أي مجموعة صعبة (لحد 12 عدّة أدق). هنقدّر أقصى وزن ترفعه مرة واحدة، ونديك أوزان الشغل. التقدير تقريبي، مش لازم تجرّب المرة الواحدة فعلًا.")}</p>
        <div className="sr-inputs">
          <label>{tx("الوزن (")}{unit})<input inputMode="decimal" enterKeyHint="next" value={w} onChange={(e) => setW(e.target.value)} placeholder="80" /></label>
          <label>{tx("العدّات")}<input inputMode="numeric" enterKeyHint="done" value={r} onChange={(e) => setR(e.target.value)} placeholder="8" /></label>
        </div>
        {one ? (<>
          <div className="glass sr-result"><span>{tx("أقصى وزن لمرة واحدة (تقديري)")}</span><b><bdi>{fmt(one)}</bdi> {unit}</b></div>
          {rows.map((z) => (
            <div key={z.pct} className="glass sr-zone"><span className="sr-pct">{z.pct}%</span><b><bdi>{fmt(z.kg)}</bdi> {unit}</b><span>{z.reps} {repsWord(z.reps)}</span><small>{z.goal}</small></div>
          ))}
          <p className="mp-note">{tx("الأوزان متقرّبة لأقرب")} {step} {unit === "رطل" ? tx("رطل") : tx("كجم")}{tx(". للتضخيم غالبًا 70 إلى 80%، وللقوة 85% فوق. ابدأ أخف شوية لو مش متأكد.")}</p>
          <h3 className="sr-h">{tx("إحماء قبل المجموعة الشاقة")}</h3>
          {warm.length ? warm.map((z) => (
            <div key={z.pct} className="glass sr-zone"><span className="sr-pct">{z.pct}%</span><b><bdi>{fmt(z.kg)}</bdi> {unit}</b><span>{z.reps} {repsWord(z.reps)}</span><small>{tx("إحماء")}</small></div>
          )) : <p className="mp-note">{tx("الوزن خفيف، مش محتاج إحماء بالأوزان دي.")}</p>}
          <h3 className="sr-h">{tx("وزن لكل عدد عدّات")}</h3>
          <div className="sr-grid">{repRows.map((z) => <div key={z.reps} className="glass sr-cell"><small>{z.reps} {repsWord(z.reps)}</small><b><bdi>{fmt(z.kg)}</bdi></b></div>)}</div>
        </>) : (w || r) ? <p className="mp-note">{tx("دخّل وزن أكبر من صفر وعدّات من 1 لحد 30.")}</p> : null}
      </>)}
      {tab === "plates" && (<>
        <p className="mp-note">{tx("دخّل الوزن الكلي اللي عايز تحمّله، وهنقولك الأقراص على كل جنب من البار.")}</p>
        <div className="sr-inputs">
          <label>{tx("الوزن الكلي (")}{unit})<input inputMode="decimal" enterKeyHint="done" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={lb ? "225" : "100"} /></label>
          <div className="sr-bar" role="group" aria-label={tx("وزن البار")}>
            <span>{tx("وزن البار")}</span>
            <div>{bars.map((b) => <button type="button" key={b} aria-pressed={barW === b} className={barW === b ? "on" : ""} onClick={() => setBar(b)}>{b}</button>)}</div>
          </div>
        </div>
        {plates && plates.tooLight && <p className="mp-note">{tx("الوزن أقل من البار نفسه.")}</p>}
        {plates && !plates.tooLight && (<>
          <div className="glass sr-result"><span>{tx("على كل جنب")}</span>{plates.perSide.length ? <span className="sr-plates">{plates.perSide.map((x) => <span key={x.plate} className="sr-plate"><b><bdi>{x.plate}</bdi></b><small><bdi dir="ltr">x{x.count}</bdi></small></span>)}</span> : <b>{tx("البار فاضي")}</b>}</div>
          <div className="glass sr-result"><span>{tx("الوزن الفعلي")}</span><b><bdi>{plates.achieved}</bdi> {unit}</b></div>
          {plates.short > 0 && <p className="mp-note">{tx("الأقراص المتاحة مش بتكمّل الوزن بالظبط. الأقرب أقل منه بـ")} <bdi>{plates.short}</bdi> {unit}.</p>}
        </>)}
        {!plates && pw !== "" && <p className="mp-note">{tx("دخّل وزن أكبر من صفر.")}</p>}
      </>)}
    </div>
  );
}
