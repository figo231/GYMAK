import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EditFoodSheet from "./EditFoodSheet";
import RamadanCard from "../../components/RamadanCard";
import BarcodeSheet from "./BarcodeSheet";
import MacroCalculator from "./MacroCalculator";
import SectionNav from "../../components/layout/SectionNav";
import Store from "../../lib/store/gymakStore";
import { guidedTargetFor, getActiveOwner } from "../../lib/guidedTarget";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import { useConfirm, usePrompt } from "../../hooks/useDialog";
import { remaining, pct, macroSplit, recentFoods } from "../../lib/foodLogic";
import ScienceLink from "../../components/ScienceLink";
import { tx, txf } from "../../lib/i18n/tx";
import { isEn } from "../../lib/i18n/lang";
import { GOAL_MODE_EN } from "../../lib/i18n/maps";

// [parse value (Arabic, fed to parseFood), English display label]
const QUICK = [["عيش بلدي", "Baladi bread"], ["كشري", "Koshari"], ["فراخ مشوية", "Grilled chicken"], ["٢ موز", "2 bananas"], ["لبن", "Milk"], ["بيض", "Eggs"]];

export default function Food() {
  const [version] = useStoreVersion();
  const toast = useToast();
  const confirm = useConfirm();
  const prompt = usePrompt();
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(null);

  const day = useMemo(() => Store.getTodayFoodLog(), [version]);
  const target = useMemo(() => Store.getDailyCalorieTarget(), [version]);
  const left = remaining(target, day.totalKcal);
  const p = pct(day.totalKcal, target);
  const m = macroSplit(day);
  const mode = useMemo(() => Store.getGoalMode(), [version]);
  const modes = Store.getGoalModes();
  const cheat = useMemo(() => Store.isCheatDay(), [version]);
  function toggleCheat() {
    const r = Store.setCheatDay(day.date, !cheat);
    if (!r.ok) toast(tx("عندك يوم حر في آخر 7 أيام. يوم حر واحد في الأسبوع."));
    else toast(r.on ? tx("النهارده يوم حر. سلسلتك محمية.") : tx("اتلغى اليوم الحر."));
  }
  const saved = useMemo(() => Store.getSavedMeals(), [version]);
  const recent = useMemo(() => recentFoods(Store.getFoodLogs(), day.date), [version]);
  const proteinTarget = useMemo(() => Store.getProteinTarget(), [version]);

  function parse(t) {
    const v = (t ?? text).trim();
    if (!v) return;
    const items = Store.parseFood(v);
    if (!items || !items.length) { setPreview(null); toast(tx("مفهمتش الأكلة. جرّب اسم الأكلة، زي: عيش بلدي أو فراخ مشوية")); return; }
    setPreview(items);
  }
  function add() {
    if (!preview) return;
    const saved = Store.logFoodEntries(preview);
    // A failed local write must not look like success: keep what was typed.
    if (!saved) { toast(tx("مقدرناش نحفظ الأكل. اللي كتبته لسه موجود، راجع مساحة الجهاز وجرّب تاني.")); return; }
    setPreview(null); setText("");
    toast(tx("اتسجّل"));
  }
  async function saveCurrent() {
    if (!preview) return;
    const v = await prompt({ title: tx("اسم الوجبة"), label: tx("مثال: فطاري المعتاد"), inputType: "text", defaultValue: "" });
    if (v == null || !String(v).trim()) return;
    const m = Store.saveMeal(v, preview);
    toast(m ? tx("اتحفظت الوجبة.") : Store.getSavedMeals().length >= 30 ? tx("معرفناش نحفظ الوجبة (الحد 30 وجبة).") : tx("معرفناش نحفظ الوجبة. راجع مساحة الجهاز وجرّب تاني."));
  }
  function logSaved(m) {
    if (!Store.logSavedMeal(m.id)) { toast(tx("مقدرناش نحفظ الأكل. اللي كتبته لسه موجود، راجع مساحة الجهاز وجرّب تاني.")); return; }
    toast(txf(`اتسجّل: {0}`, [m.name]));
  }
  async function delSaved(m) {
    const ok = await confirm({ title: tx("تمسح الوجبة المحفوظة؟"), label: Store.foodDisplayName(m.name), confirmLabel: tx("مسح"), danger: true });
    if (ok) Store.deleteSavedMeal(m.id);
  }
  async function del(i, it) {
    const ok = await confirm({ title: tx("مسح الأكلة؟"), label: Store.foodDisplayName(it.name), confirmLabel: tx("مسح"), danger: true });
    if (!ok) return;
    const snap = Store.deleteFoodItem(day.date, i);
    if (snap) toast(tx("تم المسح"), { duration: 6000, action: { label: tx("تراجع"), onClick: () => Store.restore(snap) } });
  }
  const [editing, setEditing] = useState(null);
  const [showBarcode, setShowBarcode] = useState(false);
  const [showMacros, setShowMacros] = useState(false);
  function edit(i, it) { setEditing({ i, it }); }
  function saveEdit(vals) {
    const { i } = editing; setEditing(null);
    const snap = Store.updateFoodItem(day.date, i, vals);
    snap ? toast(tx("تم التعديل"), { duration: 6000, action: { label: tx("تراجع"), onClick: () => Store.restore(snap) } }) : toast(tx("القيم مش صحيحة"));
  }

  return (
    <>
      <div className="tab-grid">
        <div className="tab-main">
      <SectionNav group="food" title={tx("الأكل")} />

      <RamadanCard kind="food" />
      <div className="section-sub">{tx("ملخص اليوم")}</div>
      <div className="food-hero" data-testid="food-hero">
        <div className="food-hero-top">
          <div>
            <div className="food-big" dir="ltr">{day.totalKcal}</div>
            <div className="food-cap">{tx("سعرة النهارده")}{target ? txf(` من {0}`, [target]) : ""}</div>
          </div>
          {left != null && (
            <div className={"food-left" + (left < 0 && !cheat ? " over" : "")}>
              <b dir="ltr">{Math.abs(left)}</b>
              <span>{left < 0 ? (cheat ? tx("يوم حر") : tx("زيادة عن الهدف")) : tx("فاضل")}</span>
            </div>
          )}
        </div>
        {target ? (
          <div className="food-bar" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}><i style={{ width: p + "%" }} /></div>
        ) : (
          <div className="food-note">{tx("سجّل وزنك في الرئيسية عشان نحسب هدف السعرات.")}</div>
        )}
        {target && guidedTargetFor(getActiveOwner()) ? <div className="food-note-dim">{tx("الهدف ده جاي من خطة أكلك المحفوظة (بعمرك وطولك ونشاطك)، فهو نفس الرقم في كل صفحات التطبيق.")}</div> : null}
        {target ? <div className="food-note-dim">{tx("الهدف تقدير تقريبي من وزنك وجنسك، مش قياس لحرقك الفعلي. لو وزنك مش بيتحرك زي ما متوقع بعد 2 إلى 3 أسابيع تسجيل منتظم، عدّل السعرات شوية. مش بديل لدكتور أو أخصائي تغذية. لو حامل أو بترضّع أو تحت 18 سنة أو عندك سكر أو ضغط أو مرض في الكلى أو تاريخ اضطراب أكل، استشير مختص.")}</div> : null}
        {target ? <ScienceLink className="on-hero" cardId="nhlbi-practical-guide-2000" /> : null}
        <div className="food-macros">
          <div><b dir="ltr">{m.p}</b><span>{tx("بروتين جم")}</span></div>
          <div><b dir="ltr">{m.c}</b><span>{tx("كارب جم")}</span></div>
          <div><b dir="ltr">{m.f}</b><span>{tx("دهون جم")}</span></div>
        </div>
      </div>

      <div className="glass food-add">
        <div className="food-add-title">{tx("كلت إيه؟")}</div>
        <textarea className="food-input" rows={2} value={text} placeholder={tx("مثال: عيش بلدي وفراخ مشوية و٢ موز")} onChange={(e) => { setText(e.target.value); setPreview(null); }} />
        <div className="food-chips">
          {QUICK.map(([q, en]) => <button type="button" key={q} className="section-pill" onClick={() => { setText(q); parse(q); }}>{isEn() ? en : q}</button>)}
        </div>
        {!preview && <button type="button" className="btn" style={{ width: "100%", marginBottom: 8 }} onClick={() => setShowBarcode(true)}>{tx("سجّل بالباركود")}</button>}
        {!preview && <button type="button" className="btn btn-primary" style={{ width: "100%" }} disabled={!text.trim()} onClick={() => parse()}>{tx("حلّل")}</button>}
        {preview && (
          <div className="food-preview">
            <div className="food-note-dim">{tx("راجع الكميات. تقدر تعدّلها بالجرام بعد التسجيل.")}</div>
            {preview.map((it, i) => (
              <div className="food-row" key={i}><span>{Store.foodDisplayName(it.name)} {Store.foodSource(it.name) === "nni" ? <small className="food-src">{tx("جدول المعهد")}</small> : null} <small dir="ltr">{Math.round(it.grams)}g</small></span><b dir="ltr">{it.kcal} kcal</b></div>
            ))}
            <button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={add}>{tx("سجّل (")}{preview.reduce((a, x) => a + x.kcal, 0)} {tx("سعرة)")}</button>
            <button type="button" className="btn" style={{ width: "100%", marginTop: 8 }} onClick={saveCurrent}>{tx("احفظ كوجبة")}</button>
          </div>
        )}
      </div>

      <div className="section-sub">{tx("أكل النهارده")}</div>
      {day.items.length === 0 ? (
        <div className="glass food-empty">{tx("لسه مسجلتش أكل النهارده.")}</div>
      ) : day.items.map((it, i) => (
        <div className="glass food-row card" key={i}>
          <div className="food-row-main"><b>{Store.foodDisplayName(it.name)}</b>{Store.foodSource(it.name) === "nni" ? <small className="food-src">{tx("جدول المعهد")}</small> : null}<small dir="ltr">{Math.round(it.grams)}g · P{it.protein} C{it.carbs} F{it.fat}</small></div>
          <b dir="ltr">{it.kcal}</b>
          <button type="button" className="hist-btn" aria-label={txf(`تعديل {0}`, [it.name])} onClick={() => edit(i, it)}>✎</button>
          <button type="button" className="hist-btn danger" aria-label={txf(`مسح {0}`, [it.name])} onClick={() => del(i, it)}>✕</button>
        </div>
      ))}
        </div>
        <aside className="tab-side">
      {saved.length > 0 && (
        <div className="saved-meals" data-testid="saved-meals">
          <div className="section-sub">{tx("وجباتك المحفوظة")}</div>
          {saved.map((m) => (
            <div key={m.id} className="glass saved-meal">
              <button type="button" className="saved-meal-main" onClick={() => logSaved(m)}>
                <b>{Store.foodDisplayName(m.name)}</b><small dir="ltr">{m.items.reduce((a, x) => a + x.kcal, 0)} kcal</small>
              </button>
              <button type="button" className="hist-btn danger" aria-label={txf(`مسح {0}`, [m.name])} onClick={() => delSaved(m)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {recent.length > 0 && (
        <div className="saved-meals recent-foods" data-testid="recent-foods">
          <div className="section-sub">{tx("أكلت مؤخرًا")}</div>
          <div className="food-chips">
            {recent.map((it, i) => (
              <button type="button" key={i} className="section-pill" onClick={() => { Store.logFoodEntries([{ ...it }]); toast(txf(`اتسجّل: {0}`, [Store.foodDisplayName(it.name)])); }}>
                {Store.foodDisplayName(it.name)} <small dir="ltr">{it.kcal}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="section-sub">{tx("هدفك")}</div>
      <div className="goal-modes-head">
        <span>{tx("هدفك")}</span>
        <b>{mode ? (isEn() && GOAL_MODE_EN[mode] ? GOAL_MODE_EN[mode].label : modes[mode].label) : tx("لسه مختارتش هدف")}</b>
      </div>
      <div className="goal-modes" data-testid="goal-modes" role="group" aria-label={tx("الهدف")}>
        {Object.entries(modes).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={mode === k} className={"goal-chip" + (mode === k ? " on" : "")} onClick={() => Store.setGoalMode(mode === k ? null : k)}>{mode === k ? "✓ " : ""}{isEn() && GOAL_MODE_EN[k] ? GOAL_MODE_EN[k].label : v.label}</button>
        ))}
      </div>
      <button type="button" className={"cheat-toggle" + (cheat ? " on" : "")} aria-pressed={cheat} onClick={toggleCheat}>{cheat ? tx("النهارده يوم حر ✓ (سلسلتك محمية)") : tx("خلّي النهارده يوم حر")}</button>
      {mode && <div className="goal-tip">{isEn() && GOAL_MODE_EN[mode] ? GOAL_MODE_EN[mode].tip : modes[mode].tip}{proteinTarget ? txf(` هدف البروتين: {0} جم.`, [proteinTarget]) : ""}</div>}
      {proteinTarget ? <ScienceLink cardId="issn-protein-2017" /> : null}
      <button type="button" className="mc-open" onClick={() => setShowMacros(true)}>{tx("حاسبة ماكروز سريعة")}</button>

      {editing && <EditFoodSheet item={editing.it} onClose={() => setEditing(null)} onSave={saveEdit} />}
        </aside>
      </div>
      <p className="food-foot">{tx("القيم تقريبية. اللي جنبه «جدول المعهد» مأخوذ من جداول المعهد القومي للتغذية (نسخة منقولة)، والباقي تقدير من وصفة شائعة.")} <Link to="/history">{tx("كل أيام الأكل في السجل")}</Link></p>
      <div style={{ textAlign: "center" }}><ScienceLink cardId="nni-food-tables-egypt" /></div>
      {showMacros && <MacroCalculator onClose={() => setShowMacros(false)} />}
      {showBarcode && <BarcodeSheet onClose={() => setShowBarcode(false)} onAdd={(it) => { if (!Store.logFoodEntries([it])) { toast(tx("مقدرناش نحفظ الأكل. راجع مساحة الجهاز وجرّب تاني.")); return; } setShowBarcode(false); toast(tx("اتسجّل")); }} />}
    </>
  );
}
