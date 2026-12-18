import "../Dashboard/dashboard25.css";
import LineIcon from "../../components/LineIcon";
import { getExerciseGuide } from "../../lib/exerciseGuides";
import { equipmentEn, difficultyEn } from "../../lib/i18n/maps";
import { isEn } from "../../lib/i18n/lang";
import MuscleFigure from "../../lib/muscleFigure";
import { buzz } from "../../lib/haptics";
import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import LoadTools from "../../components/LoadTools";
import Store from "../../lib/store/gymakStore";
import { DetailTopBar } from "../../components/layout/DetailShell";
import { useConfirm } from "../../hooks/useDialog";
import { startRest } from "../../lib/rest/restTimer";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import { localISO } from "../../lib/dateKey";
import { relDayAr } from "../../lib/homeLogic";
import { initialForm, parseLogForm, stepValue, logsOnDate, bestWeight, bestSet, beatsRecord, previousSession, volume, isBodyweight, best1RM, percentTable } from "../../lib/logLogic";
import MuscleAnatomy from "./MuscleAnatomy";
import ExerciseAnim, { hasExerciseAnim } from "../../components/ExerciseAnim";
import { useExerciseMedia } from "../../lib/exerciseMedia";
import MuscleIllustration from "../Exercises/MuscleIllustration";
import ExerciseThumb from "../Exercises/ExerciseThumb";
import TrendChart from "../Stats/TrendChart";
import { Link } from "react-router-dom";
import { findAlternatives, equipmentOptions } from "../../lib/alternatives";
import { tx, txf } from "../../lib/i18n/tx";

// Classifies a user-supplied media URL so we know whether to render a
// <video>, an <img> (gif/still), or a YouTube embed. Anything we can't
// confidently classify falls back to the illustration — never a broken
// or low-quality placeholder.
function getMediaKind(url) {
  if (!url) return null;
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".mp4") || clean.endsWith(".webm") || clean.endsWith(".mov")) return "video";
  if (clean.endsWith(".gif") || clean.endsWith(".jpg") || clean.endsWith(".jpeg") || clean.endsWith(".png") || clean.endsWith(".webp")) return "image";
  if (/youtube\.com|youtu\.be/.test(url)) return "youtube";
  return "image";
}
function toYouTubeEmbed(url) {
  const m = url.match(/(?:youtu\.be\/|v=)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : url;
}

export default function ExerciseDetailRoute() {
  const { id } = useParams();
  // remount per exercise so the form never carries values from another one
  return <ExerciseDetail key={id || "default"} id={id} />;
}

function ExerciseDetail({ id }) {
  const navigate = useNavigate();
  const confirmAsync = useConfirm();
  const [version] = useStoreVersion();
  const toast = useToast();
  const exerciseId = id || "bench-press-barbell";
  const exercise = Store.getExerciseById(exerciseId);
  const guide = getExerciseGuide(exercise, isEn() ? "en" : "ar");
  const meta = Store.getMuscleMeta(exercise ? exercise.muscle : "chest");
  const last = Store.getLastExerciseLog(exerciseId);
  const mediaKind = exercise ? getMediaKind(exercise.mediaUrl) : null;
  const localMedia = useExerciseMedia(exerciseId, !!(exercise && exercise.localMedia));
  const unit = Store.unitLabel();
  const today = localISO();
  const allLogs = Store.getExerciseLogs(exerciseId);
  void version;
  const todaySets = logsOnDate(allLogs, today);
  const prevSession = previousSession(allLogs, today);
  const best = bestWeight(allLogs);
  // One point per session: the heaviest set that day, oldest first, last 12.
  const sessionPoints = (() => {
    const byDate = new Map();
    for (const l of allLogs) {
      const v = l.weight || 0;
      if (!byDate.has(l.date) || v > byDate.get(l.date)) byDate.set(l.date, v);
    }
    return [...byDate.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .slice(-12)
      .map(([date, value]) => ({ date, value: Store.toDisplayWeight(value) }));
  })();
  // A real single, not an estimate: the heaviest set actually logged for one rep.
  const actualSingle = allLogs.filter((l) => (l.reps || 0) === 1 && (l.weight || 0) > 0).reduce((m, l) => Math.max(m, l.weight), 0);
  const orm = exercise?.unit === "sec" ? null : best1RM(allLogs);
  const ormDisplay = orm ? Store.toDisplayWeight(orm.value) : 0;
  // How many exercises share this muscle group, for the panel's second column.
  const groupCount = exercise ? Store.getExercises({ includeHidden: true }).filter((e) => e.muscle === exercise.muscle).length : 0;
  const ormStep = unit === "lb" || unit === "رطل" ? 5 : 2.5;
  const ormTable = orm ? percentTable(ormDisplay, ormStep) : [];
  const [showOrm, setShowOrm] = useState(false);
  const [tab, setTab] = useState("log");
  const [altEq, setAltEq] = useState("all");
  const alts = exercise ? findAlternatives(exercise, Store.getExercises(), { limit: 12 }) : [];
  const altOpts = equipmentOptions(alts);
  const altShown = (altEq === "all" ? alts : alts.filter((a) => a.equipment === altEq)).slice(0, 6);
  const fav = Store.getFavoriteIds().includes(exerciseId);
  const secUnit = !!(exercise && exercise.unit === "sec");

  const init = initialForm(exercise, last, (kg) => Store.toDisplayWeight(kg));
  const [weight, setWeight] = useState(init.weight);
  const [sets, setSets] = useState(init.sets);
  const [reps, setReps] = useState(init.reps);
  const [rir,setRir]=useState("");
  const [error, setError] = useState(null);
  // Which field the message belongs to, so it shows under that input instead of
  // under the save button where nobody looks for it.
  const [errorField, setErrorField] = useState(null);
  const [justSaved, setJustSaved] = useState(null);
  const weightRef = useRef(null);
  const setsRef = useRef(null);
  const repsRef = useRef(null);
  const refs = { weight: weightRef, sets: setsRef, reps: repsRef };

  useEffect(() => {
    document.title = exercise ? `${exercise.name} — GYMAK` : "GYMAK";
  }, [exercise]);
  useEffect(() => {
    if (!justSaved) return undefined;
    const t = setTimeout(() => setJustSaved(null), 3000);
    return () => clearTimeout(t);
  }, [justSaved]);

  function bump(field, dir) {
    setError(null);
    const set = field === "weight" ? setWeight : field === "sets" ? setSets : setReps;
    const cur = field === "weight" ? weight : field === "sets" ? sets : reps;
    set(stepValue(cur, dir, field, unit));
    buzz(6);
  }

  function handleSave() {
    if (!exercise) return;
    const r = parseLogForm({ weight: exercise?.muscle === "cardio" ? "0" : weight, sets, reps }, (v) => Store.fromDisplayWeight(v), secUnit);
    if (!r.ok) {
      setError(r.error);
      setErrorField(r.field || null);
      const el = refs[r.field] && refs[r.field].current;
      if (el) el.focus();
      return;
    }
    if(rir!=="" && r.sets!==1){setError(tx("تقييم المجهود لمجموعة واحدة. خلّي عدد المجموعات1 أو سيب التقييم فاضي."));setErrorField("rir");return;}
    setError(null);
    setErrorField(null);
    const before = Store.getExerciseLogs(exerciseId).length;
    const prevBest = bestSet(Store.getExerciseLogs(exerciseId));
    Store.logSet(exerciseId, r.kg, r.sets, r.reps, rir===""?null:Number(rir));
    const saved = Store.getExerciseLogs(exerciseId).at(-1);
    buzz(15);
    if (exercise.muscle !== "cardio") startRest();
    // A record is the heaviest set for this exercise, ties going to more reps.
    const record = exercise.muscle !== "cardio" && r.kg > 0 && beatsRecord(prevBest, r.kg, r.reps);
    setJustSaved({ index: before, xp: !!(saved && saved.xp), record });
    // The rest timer opens right after this; make sure the confirmation and the
    // log button are not hidden behind it.
    requestAnimationFrame(() => {
      const row = document.querySelector(".log-saved");
      if (!row) return;
      const panel = document.querySelector('[role="status"][aria-live="polite"]');
      const panelTop = panel ? panel.getBoundingClientRect().top : window.innerHeight;
      const overlap = Math.round(row.getBoundingClientRect().bottom - Math.min(panelTop, window.innerHeight) + 12);
      if (overlap > 0) window.scrollBy({ top: overlap, behavior: "smooth" });
    });
  }

  function undoLast() {
    if (!justSaved) return;
    const snap = Store.deleteExerciseLog(exerciseId, justSaved.index);
    setJustSaved(null);
    if (snap) toast(tx("اتلغت المجموعة"), { duration: 5000, action: { label: tx("تراجع"), onClick: () => Store.restore(snap) } });
  }

  async function removeSet(l) {
    const ok = await confirmAsync({ title: tx("مسح المجموعة؟"), label: `${Store.formatWeight(l.weight)} × ${l.sets}×${l.reps}`, confirmLabel: tx("مسح"), danger: true });
    if (!ok) return;
    const snap = Store.deleteExerciseLog(exerciseId, l.i);
    if (snap) toast(tx("تم مسح المجموعة"), { duration: 6000, action: { label: tx("تراجع"), onClick: () => Store.restore(snap) } });
  }

  function toggleFav() { Store.toggleFavorite(exerciseId); buzz(8); }

  const fmtSet = (l) => exercise?.muscle === "cardio" ? `${l.sets}×${l.reps} ${isEn()?"sec":"ث"}` : txf(`{0} · {1}×{2}{3}`, [l.weight > 0 ? Store.formatWeight(l.weight) : (isBodyweight(exercise) ? tx("وزن الجسم") : tx("بدون وزن")), l.sets, l.reps, secUnit ? tx(" ث") : ""]);

  async function handleDelete() {
    if (!exercise) return;
    const ok = await confirmAsync({
      title: txf(`تحذف "{0}" نهائيًا من مكتبة تمارينك؟`, [exercise.name]),
      danger: true, confirmLabel: tx("حذف"), cancelLabel: tx("إلغاء"),
    });
    if (ok) {
      Store.deleteExercise(exercise.id);
      navigate("/exercises");
    }
  }

  return (
    <>
      <header className={"xd-hero" + (exercise?.muscle === "cardio" ? " cardio-hero" : "")} style={exercise ? { "--mc": meta.color } : undefined}>
        <div className="xd-bar">
          <button type="button" className="xd-ico" aria-label={tx("رجوع")} onClick={() => navigate(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <div className="xd-bar-end">
            {exercise && (
              <button type="button" className={"xd-ico" + (fav ? " on" : "")} aria-pressed={fav} aria-label={fav ? tx("شيل من المفضلة") : tx("ضيف للمفضلة")} onClick={toggleFav}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" /></svg>
              </button>
            )}
            {exercise && (
              <button type="button" className="xd-ico detail-delete-btn" aria-label={tx("حذف التمرين")} onClick={handleDelete}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z" /></svg>
              </button>
            )}
          </div>
        </div>
        {exercise && hasExerciseAnim(exercise.id) && (
          <div className="xd-photo"><ExerciseAnim exerciseId={exercise.id} still alt={exercise.name} /></div>
        )}
        {exercise && exercise.muscle !== "cardio" && !hasExerciseAnim(exercise.id) && <div className="xd-art" aria-hidden="true"><MuscleIllustration muscle={exercise.muscle} color={meta.color} size={150} /></div>}
        <div className="xd-meta">
          <span className="xd-kicker">{exercise ? exercise.muscleLabel + (exercise.secondary ? " + " + exercise.secondary : "") : ""}</span>
          <h1 className="xd-title">{exercise ? exercise.name : tx("تمرين غير موجود")}</h1>
          {exercise && (
            <div className="xd-chips">
              {exercise.equipment && <span className="xd-chip">{isEn() ? equipmentEn(exercise.equipment) : exercise.equipment}</span>}
              {exercise.difficulty && <span className="xd-chip">{isEn() ? difficultyEn(exercise.difficulty) : exercise.difficulty}</span>}
              {best > 0 && <span className="xd-chip hot">{tx("أفضل")} {Store.formatWeight(best)}</span>}
            </div>
          )}
        </div>
      </header>
      {exercise && exercise.muscle !== "cardio" && <section className="glass muscle-figure-panel" aria-label={tx("العضلات المستهدفة")}>
        <h2>{tx("العضلات المستهدفة")}</h2><p>{tx("اللون الذهبي بيوضح مجموعة")} {exercise.muscleLabel}{tx(". الرسم للتوضيح، مش لقياس نشاط العضلة.")}</p>
        <div className="muscle-figure-pair"><div><MuscleFigure view="front" highlight={exercise.muscle} width={110} label={txf(`العضلات من الأمام: {0}`, [exercise.muscleLabel])} /><small>{tx("أمام")}</small></div><div><MuscleFigure view="back" highlight={exercise.muscle} width={110} label={txf(`العضلات من الخلف: {0}`, [exercise.muscleLabel])} /><small>{tx("خلف")}</small></div></div>
      <div className="muscle-figure-stats"><div><b>{groupCount}</b><span>{tx("تمرين في نفس المجموعة")}</span></div><div><b dir="ltr">{exercise.sets}×{exercise.reps}</b><span>{tx("الافتراضي: مجموعات × عدات")}</span></div></div></section>}


      {exercise && (
        <div className="xd-tabs" role="tablist" aria-label={tx("أقسام التمرين")}>
          {[["log", tx("سجّل")], ["how", tx("الأداء")], ["more", tx("السجل والبدائل")]].map(([id, l]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={"xd-tab" + (tab === id ? " on" : "")} onClick={() => setTab(id)}>{l}</button>
          ))}
        </div>
      )}

      {!exercise && (
        <div className="glass" style={{ padding: 14 }}>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
            {tx("مينفعش نسجل أداء لتمرين مش موجود. ارجع لمكتبة التمارين واختار تمرين من القائمة.")}
          </p>
        </div>
      )}
      {tab === "log" && (<>
      {exercise && (
      <div className="glass log-card" id="log">
        <div className="log-head">
          <span className="log-title">{tx("سجّل مجموعة")}</span>
          {best > 0 && <span className="log-best">{tx("أفضل وزن:")} {Store.formatWeight(best)}</span>}
        </div>
        {prevSession && (
          <div className="log-prev">
            <span>{tx("آخر مرة (")}{relDayAr(prevSession.date, today)})</span>
            <b dir="ltr">{prevSession.sets.map((l) => `${l.weight > 0 ? Store.toDisplayWeight(l.weight) : 0}×${l.sets}×${l.reps}`).slice(0, 3).join("  ·  ")}</b>
          </div>
        )}
        {!prevSession && allLogs.length === 0 && <div className="log-prev"><span>{tx("أول مرة تسجل التمرين ده. ابدأ بوزن خفيف.")}</span></div>}
        {last && <div className="last-set-row"><div><small>{isEn()?"Last recorded set":"آخر مجموعة مسجلة"}</small><strong dir="ltr">{secUnit?`${last.reps} ${isEn()?"sec":"ث"}`:`${Store.toDisplayWeight(last.weight||0)} ${unit} × ${last.reps}`}</strong></div><button type="button" onClick={()=>{setWeight(String(exercise?.muscle==='cardio'?0:Store.toDisplayWeight(last.weight||0)));setReps(String(last.reps));setSets('1');setRir('');setError(null);toast(isEn()?'Copied into the form. Review, then save.':'اتحطت في الخانات. راجعها وسجّل لما تكون جاهز.');}}><LineIcon name="copy" size={16}/>{isEn()?"Copy one set":"كرر مجموعة واحدة"}</button></div>}
        <div className="log-grid3" style={exercise?.muscle === "cardio" ? { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } : undefined}>
            {exercise?.muscle !== "cardio" && <div className="log-field">
              <label className="log-label" htmlFor="log-weight">{tx("الوزن (") + unit + ")"}</label>
              <div className="stepper">
                <button type="button" className="step-btn" aria-label={tx("أقل الوزن")} disabled={exercise?.muscle === "cardio"} onClick={() => bump("weight", -1)}>−</button>
                <input id="log-weight" ref={weightRef} type="number" inputMode="decimal" dir="ltr" value={weight} min="0" disabled={exercise?.muscle === "cardio"}
                  onChange={(e) => { setError(null); setWeight(e.target.value); }} aria-invalid={error && error.includes("الوزن") ? true : undefined} />
                <button type="button" className="step-btn" aria-label={tx("أكتر الوزن")} disabled={exercise?.muscle === "cardio"} onClick={() => bump("weight", 1)}>+</button>
              </div>
              {error && errorField === "weight" && <p className="log-error" role="alert">{error}</p>}
            </div>}
            <div className="log-field">
              <label className="log-label" htmlFor="log-sets">{tx("مجموعات")}</label>
              <div className="stepper">
                <button type="button" className="step-btn" aria-label={tx("أقل المجموعات")} onClick={() => bump("sets", -1)}>−</button>
                <input id="log-sets" ref={setsRef} type="number" inputMode="numeric" dir="ltr" value={sets} min="0"
                  onChange={(e) => { setError(null); setSets(e.target.value); }} aria-invalid={error && error.includes("المجموعات") ? true : undefined} />
                <button type="button" className="step-btn" aria-label={tx("أكتر المجموعات")} onClick={() => bump("sets", 1)}>+</button>
              </div>
              {error && errorField === "sets" && <p className="log-error" role="alert">{error}</p>}
            </div>
            <div className="log-field">
              <label className="log-label" htmlFor="log-reps">{secUnit ? tx("ثواني") : tx("تكرارات")}</label>
              <div className="stepper">
                <button type="button" className="step-btn" aria-label={tx("أقل التكرارات")} onClick={() => bump("reps", -1)}>−</button>
                <input id="log-reps" ref={repsRef} type="number" inputMode="numeric" dir="ltr" value={reps} min="0"
                  onChange={(e) => { setError(null); setReps(e.target.value); }} aria-invalid={error && error.includes("التكرارات") ? true : undefined} />
                <button type="button" className="step-btn" aria-label={tx("أكتر التكرارات")} onClick={() => bump("reps", 1)}>+</button>
              </div>
              {error && errorField === "reps" && <p className="log-error" role="alert">{error}</p>}
            </div>
        </div>
        {exercise?.muscle === "cardio" && <p className="log-hint">{isEn()?"Log duration in seconds. Keep weight at 0, machine resistance is not kilograms.":"سجّل المدة بالثواني وسيب الوزن 0. مقاومة الجهاز مش وزن بالكيلو."}</p>}
        {exercise?.muscle !== "cardio" && isBodyweight(exercise) && <p className="log-hint">{tx("الوزن 0 معناه وزن الجسم بس.")}</p>}
        {!secUnit && <div className="rir-field"><label htmlFor="log-rir">{tx("كان فاضلك كام عدة؟")} <small>{tx("اختياري · لكل مجموعة لوحدها")}</small></label><select id="log-rir" value={rir} onChange={e=>{setRir(e.target.value);setError(null);}}><option value="">{tx("من غير تقييم")}</option>{[0,1,2,3,4,5].map(n=><option value={n} key={n}>{n===0?tx("0 · مكنش فاضل عدة بنفس الأداء"):n===5?tx("5+ · كان فاضل5 عدات أو أكتر"):`${n} ${tx('عدات بنفس الأداء')}`}</option>)}</select><p className="log-hint">{tx("تقديرك الشخصي، مش اختبار لازم توصل فيه للفشل. لو في ألم وقف. التقييم محفوظ على الجهاز وداخل النسخة الاحتياطية.")}</p></div>}
        {error && errorField === "rir" && <p className="log-error" role="alert">{error}</p>}
        {error && !errorField && <p className="log-error" role="alert">{error}</p>}
        <button type="button" className="log-btn" onClick={handleSave}>{tx("تسجيل المجموعة")}</button>
        {justSaved && (
          <div className="log-saved" role="status">
            <span>{tx("تم الحفظ ✓")}{justSaved.xp ? " +25 XP" : ""}{justSaved.record && <b className="log-record">{tx("رقم قياسي جديد")}</b>}</span>
            <button type="button" onClick={undoLast}>{tx("تراجع")}</button>
          </div>
        )}
        {orm && (
          <div className="orm">
            <button type="button" className="orm-head" aria-expanded={showOrm} onClick={() => setShowOrm((v) => !v)}>
              <span>{tx("الحد الأقصى المقدّر (1RM)")}</span>
              <b dir="ltr">{Math.round(ormDisplay * 10) / 10} {unit}</b>
            </button>
            {showOrm && (
              <div className="orm-body">
                <p className="orm-note">{tx("تقدير من أفضل مجموعة ليك (")}{Store.formatWeight(orm.from.weight)} × {orm.from.reps}{tx("). دقيق لحد 12 تكرار تقريبًا. استخدمه كدليل مش كحقيقة ثابتة.")}</p>
                <div className="orm-table" role="table">
                  {ormTable.map((r) => (
                    <div className="orm-row" role="row" key={r.percent}>
                      <span role="cell" dir="ltr">{r.percent}%</span>
                      <b role="cell" dir="ltr">{r.weight} {unit}</b>
                      <span role="cell" className="orm-reps">~{r.reps} {tx("تكرار")}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {!secUnit && exercise?.muscle !== "cardio" && !isBodyweight(exercise) && <LoadTools weight={weight} unit={unit} barbell={exercise?.equipment === "بار"} />}
        {exercise.muscle !== "cardio" && allLogs.length > 0 && (
          <section className="glass" style={{ padding: 16, marginTop: 14 }} aria-label={tx("تطور التمرين")}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
              <h2 style={{ fontSize: 16, margin: 0 }}>{tx("تطور التمرين")}</h2>
              <span style={{ fontSize: 13, color: "var(--text-dim)" }}>{sessionPoints.length} {tx("جلسة")}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 12 }}>
              <div><b style={{ display: "block", fontSize: 18 }} dir="ltr">{best > 0 ? Store.formatWeight(best) : "—"}</b><span style={{ fontSize: 13, color: "var(--text-dim)" }}>{tx("أفضل وزن")}</span></div>
              <div><b style={{ display: "block", fontSize: 18 }} dir="ltr">{actualSingle > 0 ? Store.formatWeight(actualSingle) : "—"}</b><span style={{ fontSize: 13, color: "var(--text-dim)" }}>{tx("أفضل تكرار واحد")}</span></div>
              <div><b style={{ display: "block", fontSize: 18 }} dir="ltr">{orm ? Store.formatWeight(orm.value) : "—"}</b><span style={{ fontSize: 13, color: "var(--text-dim)" }}>{tx("1RM مقدّر")}</span></div>
            </div>
            <TrendChart points={sessionPoints} unit={unit} label={exercise.name} />
          </section>
        )}
        {todaySets.length > 0 && (
          <div className="log-today">
            <div className="log-today-head"><span>{tx("النهارده ·")} {todaySets.length} {todaySets.length === 1 ? tx("تسجيلة") : tx("تسجيلات")}</span>{!secUnit && <span dir="ltr">{Store.formatWeight(volume(todaySets))}</span>}</div>
            {todaySets.map((l, idx) => {
              // Same set number in the last session, so the column reads as a
              // comparison rather than a second list.
              const prev = prevSession?.sets?.[idx] || null;
              const diff = prev ? Math.round(((l.weight || 0) - (prev.weight || 0)) * 100) / 100 : null;
              return (
              <div className="log-today-row" key={l.i}>
                <span>{fmtSet(l)}{l.rir!=null&&<small className="rir-tag">{tx("فاضل")} {l.rir===5?"5+":l.rir} {tx("عدة")}</small>}</span>
                {prev && <small className="log-prev-col">
                  <span>{tx("السابق")}</span>
                  <bdi dir="ltr">{Store.toDisplayWeight(prev.weight || 0)}×{prev.sets}×{prev.reps}</bdi>
                  {diff !== null && diff !== 0 && <i dir="ltr" className={diff > 0 ? "up" : "down"}>{diff > 0 ? "+" : ""}{diff}</i>}
                </small>}
                <button type="button" aria-label={tx("مسح المجموعة")} onClick={() => removeSet(l)}>{tx("مسح")}</button>
              </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      </>)}

      {tab === "how" && (<>
      {exercise && hasExerciseAnim(exercise.id) && (
        <div className="media-frame media-frame-lg">
          <span className="media-tag">{tx("طريقة الأداء")}</span>
          <ExerciseAnim exerciseId={exercise.id} alt={exercise.name} />
        </div>
      )}

      {exercise?.muscle !== "cardio" && <div className="media-frame media-frame-lg anatomy-frame">
        <span className="media-tag">{tx("خريطة العضلات")}</span>
        <MuscleAnatomy
          muscle={exercise ? exercise.muscle : "chest"}
          muscleLabel={exercise ? exercise.muscleLabel : ""}
          secondary={exercise ? exercise.secondary : ""}
          color={meta.color}
        />
      </div>}

      {localMedia.url && (
        <div className="media-frame media-frame-lg">
          <span className="media-tag">{tx("صورتك أنت (على جهازك بس)")}</span>
          {localMedia.kind === "video" ? (
            <video className="media-real" src={localMedia.url} autoPlay loop muted playsInline controls />
          ) : (
            <img className="media-real" src={localMedia.url} alt={exercise.name} />
          )}
        </div>
      )}

      {mediaKind && (
        <div className="media-frame media-frame-sm">
          {mediaKind === "video" ? (
            <video className="media-real" src={exercise.mediaUrl} autoPlay loop muted playsInline controls />
          ) : mediaKind === "youtube" ? (
            <iframe className="media-real" src={toYouTubeEmbed(exercise.mediaUrl)} title={exercise.name} allow="autoplay; encrypted-media" allowFullScreen />
          ) : (
            <img className="media-real" src={exercise.mediaUrl} alt={exercise.name} />
          )}
        </div>
      )}

      {exercise && exercise.muscle !== "cardio" && (
        <div className="glass muscle-card">
          <div className="muscle-card-row">
            <div className="muscle-illo-frame" style={{ background: `radial-gradient(circle at 40% 30%, ${meta.color}22, transparent 70%)` }}>
              <MuscleIllustration muscle={exercise.muscle} color={meta.color} size={54} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="muscle-legend">
                <div className="legend-item"><span className="legend-dot" style={{ background: "var(--accent-text)", color: "var(--accent-text)" }} />{tx("أساسية")}</div>
                <div className="legend-item"><span className="legend-dot" style={{ background: "var(--text-secondary)", color: "var(--text-secondary)" }} />{tx("مساعدة")}</div>
              </div>
              <div className="muscle-tags">
                <span className="m-tag primary">{exercise.muscleLabel}</span>
                {exercise.secondary && <span className="m-tag secondary">{exercise.secondary}</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {exercise && exercise.instructions?.length ? (
        <div>
          <p className="section-title">{tx("طريقة الأداء الصحيح")}</p>
          {(guide?.summary || exercise.description) && <p className="ex-description">{guide?.summary || exercise.description}</p>}
          {guide && <section className="glass exercise-guide-block"><h3>{isEn()?"Before you start":exercise?.only === "female"?"قبل ما تبدئي":"قبل ما تبدأ"}</h3><p>{guide.setup}</p></section>}
          <div className="glass steps-card">
            {(guide?.steps || exercise.instructions).map((step, i) => (
              <div className="step-row" key={i}>
                <div className="step-num">{i + 1}</div>
                <div className="step-txt">{step}</div>
              </div>
            ))}
          </div>
          {guide && <>
            <section className="glass exercise-guide-block"><h3>{isEn()?"What to feel":exercise?.only === "female"?"تحسي بإيه؟":"تحس بإيه؟"}</h3><p>{guide.feel}</p></section>
            <section className="glass exercise-guide-block"><h3>{isEn()?"Common mistakes":"أخطاء شائعة"}</h3><ul>{guide.mistakes.map(m=><li key={m}>{m}</li>)}</ul></section>
          </>}
          <div className="tip-card">
            <div className="tip-ic">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--warn-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /><circle cx="12" cy="12" r="4" /></svg>
            </div>
            <div className="tip-txt"><b>{tx("نصيحة:")}</b> {guide?.safety || (isEn()?"Stop for sharp or joint pain. Do not push through it. Seek professional advice if pain persists.":"لو حسيت بألم حاد أو في المفصل، وقف الحركة وما تكملش على الألم. لو الألم مستمر، اسأل مختص.")}</div>
          </div>
        </div>
      ) : (
        <div className="glass" style={{ padding: 14 }}>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
            {tx("التمرين ده مضاف منك، فمعندناش خطوات أداء جاهزة ليه.")}
          </p>
        </div>
      )}

      </>)}

      {tab === "more" && exercise && (<>
      <div className="xd-hist">
        <p className="section-title">{tx("آخر التسجيلات")}</p>
        {allLogs.length === 0 ? <div className="glass" style={{ padding: 14, fontSize: 13, color: "var(--text-secondary)" }}>{tx("لسه مسجلتش التمرين ده.")}</div> : allLogs.slice(-8).reverse().map((l, k) => (
          <div className="glass xd-hrow" key={k}><span>{relDayAr(l.date, today)}</span><b dir="ltr">{fmtSet(l)}</b></div>
        ))}
      </div>
      {alts.length > 0 && (
        <div className="alts">
          <p className="section-title">{tx("بدائل للتمرين ده")}</p>
          <p className="alts-sub">{tx("مفيش المعدة أو التمرين مش مناسب؟ جرّب واحد من دول لنفس العضلة.")}</p>
          <div className="goal-tabs" role="tablist" aria-label={tx("نوع المعدة")}>
            {["all", ...altOpts].map((o) => (
              <button key={o} type="button" role="tab" aria-selected={altEq === o} className={"goal-tab" + (altEq === o ? " on" : "")} onClick={() => setAltEq(o)}>{o === "all" ? tx("الكل") : o}</button>
            ))}
          </div>
          {altShown.map((a) => (
            <Link key={a.id} to={`/exercise/${encodeURIComponent(a.id)}`} className="glass alt-row">
              <ExerciseThumb color={Store.getMuscleMeta(a.muscle).color} muscle={a.muscle} exerciseId={a.id} localMedia={a.localMedia} name={a.name} />
              <div className="alt-main">
                <div className="alt-name">{a.name}</div>
                <div className="alt-meta">{[a.equipment, a.difficulty, a.sets && a.reps ? `${a.sets}×${a.reps}` : null].filter(Boolean).join(" · ")}</div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </Link>
          ))}
        </div>
      )}
      </>)}
    </>
  );
              }
