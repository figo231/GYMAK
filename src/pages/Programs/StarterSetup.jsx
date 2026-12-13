// برنامج البداية — two answers (weight, daily activity) to one of the app's
// ready-made programs. Skippable at every step, resumable (the answers are kept
// on this device, like the diet wizard), and re-openable later to change them.
//
// It never replaces a coach's program: if the program a coach sent is the one
// running, the screen offers to keep it and stops there. It also mirrors the
// diet wizard's safety question: when that is flagged, no program is generated
// and the person is sent to a specialist instead.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SectionNav from "../../components/layout/SectionNav";
import Store from "../../lib/store/gymakStore";
import { useAuth } from "../../hooks/useAuth";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import { latestAssignment } from "../../lib/coach/coachApi";
import { STARTER_ACTIVITIES, STARTER_DEFAULTS, starterAssessment, WEIGHT_MAX, WEIGHT_MIN, validActivity, validWeight } from "../../lib/starterProgram";
import { loadStarterSetup, saveStarterSetup } from "../../lib/starterProgramDraft";
import { programDisplay } from "../../lib/i18n/programsEn";
import { tx, txf } from "../../lib/i18n/tx";

const card = { padding: 14, borderRadius: 14, border: "1px solid var(--border-soft)", background: "rgba(var(--ink), .04)", marginBottom: 10 };
const row = { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 };
const field = { width: "100%", padding: 12, borderRadius: 12, border: "1px solid var(--border-soft)", background: "rgba(var(--ink), .10)", color: "inherit", font: "inherit", fontSize: 16 };

export default function StarterSetup() {
  const { user } = useAuth();
  if (!user?.id) return null;
  return <StarterSetupBody key={user.id} owner={user.id} />;
}

function StarterSetupBody({ owner }) {
  const [version, refresh] = useStoreVersion();
  const toast = useToast();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(() => loadStarterSetup(owner));
  const [answers, setAnswers] = useState(() => ({ ...STARTER_DEFAULTS, ...((saved && saved.answers) || {}) }));
  const [step, setStep] = useState(() => (saved ? saved.step : 0));
  const [status, setStatus] = useState(() => (saved ? saved.status : "draft"));
  const [error, setError] = useState("");
  const [coachProgramId, setCoachProgramId] = useState(null);
  const gender = Store.getProfile().gender;
  const active = useMemo(() => Store.getActiveProgram(), [version]);

  // Is the program running right now the one a coach sent?
  useEffect(() => {
    let live = true;
    latestAssignment()
      .then((a) => {
        if (!live || !a || !a.program_id) return;
        const now = Store.getActiveProgram();
        if (now && now.id === a.program_id) setCoachProgramId(a.program_id);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [owner]);

  const assessment = useMemo(() => starterAssessment({ ...answers, ack: true }, gender), [answers, gender]);
  const chosen = assessment.programId ? Store.getPrograms().find((p) => p.id === assessment.programId) : null;
  const shown = chosen ? programDisplay(chosen) : null;
  const coachProgram = coachProgramId ? Store.getPrograms().find((p) => p.id === coachProgramId) : null;
  const editing = status !== "done";

  function persist(next) {
    try {
      const written = saveStarterSetup(owner, next);
      setSaved(written);
      setStatus(written.status);
      setError("");
      return written;
    } catch {
      setError(tx("مقدرناش نحفظ إجاباتك على الجهاز. جرّب تاني."));
      return null;
    }
  }

  function set(key, value) {
    setAnswers((cur) => ({ ...cur, [key]: value }));
    setError("");
  }

  function skip() {
    persist({ answers, step, status: status === "done" ? "done" : "draft", programId: saved?.programId ?? null });
    navigate("/programs");
  }

  function nextStep() {
    if (step === 0 && !validWeight(answers.weight)) { setError(tx("اكتب وزنك بالكيلو. لازم يكون بين 25 و 250.")); return; }
    if (step === 1 && !validActivity(answers.activity)) { setError(tx("اختار مستوى نشاطك.")); return; }
    const to = Math.min(2, step + 1);
    setStep(to);
    // Reaching the review with the medical question flagged is itself the
    // answer: remember it, so the screen opens on the specialist note next time
    // and the first-run ask stops coming back.
    const nextStatus = to === 2 && answers.medical ? "specialist" : "draft";
    persist({ answers, step: to, status: nextStatus, programId: saved?.programId ?? null });
  }

  function apply() {
    const a = starterAssessment(answers, gender);
    if (a.error === "invalid") { setStep(0); setError(tx("راجع الوزن والنشاط.")); return; }
    if (a.error === "specialist") { persist({ answers, step: 2, status: "specialist" }); return; }
    if (a.error === "ack") { setError(tx("راجع التنبيه ووافق عليه الأول.")); return; }
    if (coachProgramId) return;
    try {
      Store.applyProgram(a.programId);
    } catch {
      setError(tx("مقدرناش نطبّق البرنامج. جرّب تاني."));
      return;
    }
    persist({ answers, step: 2, status: "done", programId: a.programId });
    refresh();
    toast(tx("البرنامج اتطبّق. تقدر تعدّله أو تغيّره من البرامج."));
  }

  function startOver() {
    setStatus("draft");
    setStep(0);
    persist({ answers, step: 0, status: "draft", programId: saved?.programId ?? null });
  }

  const medical = (
    <>
      <label className="dw-check" style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, lineHeight: 1.6 }}>
        <input type="checkbox" checked={!!answers.medical} onChange={(e) => set("medical", e.target.checked)} style={{ marginTop: 3 }} />
        <span>{tx("حمل أو رضاعة، حالة طبية أو أدوية بتأثر على التمرين، إصابة أو عملية جراحية، تاريخ اضطراب أكل، أو حساسية شديدة/غير موجودة في القائمة")}</span>
      </label>
      <p className="pc-hint" style={{ marginTop: 8 }}>{tx("لو أي ده ينطبق عليك، هنوجّهك لمختص بدل ما نطلع برنامج تلقائي.")}</p>
    </>
  );

  return (
    <>
      <SectionNav group="train" title={tx("تدريب")} />
      <div className="page-head">
        <div>
          <h1 className="page-title">{tx("برنامج البداية")}</h1>
          <div className="page-count">{editing ? txf(`خطوة {0} من 3`, [step + 1]) : tx("برنامجك جاهز")}</div>
        </div>
      </div>

      {status === "done" && !editing ? (
        <section className="glass" style={card}>
          <div style={{ fontSize: 12, color: "var(--text-dim)", fontWeight: 700 }}>{tx("البرنامج الحالي")}</div>
          <div style={{ fontSize: 16, fontWeight: 800, margin: "4px 0" }}>{active ? programDisplay(active).name : shown ? shown.name : ""}</div>
          {active && <div style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{programDisplay(active).daysPerWeek}</div>}
          <p className="pc-hint" style={{ marginTop: 10 }}>{tx("إجاباتك محفوظة على جهازك بس. تقدر تغيّرها وتطبّق برنامج تاني في أي وقت، أو تعدّل برنامجك الحالي من البرامج.")}</p>
          <div style={row}>
            <button type="button" className="btn btn-primary" onClick={startOver}>{tx("غيّر إجاباتي")}</button>
            <Link to="/programs" className="btn" style={{ textDecoration: "none" }}>{tx("البرامج ←")}</Link>
            <Link to="/exercises/picker" className="btn" style={{ textDecoration: "none" }}>{tx("اختار تمارينك ←")}</Link>
          </div>
        </section>
      ) : coachProgramId ? (
        <section className="glass" style={card} data-testid="starter-coach-kept">
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{tx("عندك برنامج من مدربك شغال")}</div>
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 6px" }}>{tx("هنخليه زي ما هو. البرنامج اللي بتبعته مدربك مش بنستبدله تلقائي. لو عايز تغيّره، كلم مدربك أو غيّره بنفسك من البرامج.")}</p>
          {coachProgram && <div style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{programDisplay(coachProgram).name}</div>}
          <div style={row}>
            <Link to="/programs" className="btn btn-primary" style={{ textDecoration: "none" }}>{tx("شوف البرامج ←")}</Link>
            <Link to="/coach" className="btn" style={{ textDecoration: "none" }}>{tx("مدربيني ←")}</Link>
          </div>
        </section>
      ) : step === 0 ? (
        <section className="glass" style={card}>
          <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{tx("وزنك كام؟")}</h2>
          <p className="pc-hint" style={{ marginBottom: 10 }}>{tx("بيتحفظ على جهازك بس، ومش بيتبعت للسيرفر ولا بيظهر لحد.")}</p>
          <label style={{ display: "block", fontSize: 12.5, color: "var(--text-dim)", marginBottom: 6 }}>{tx("الوزن (كجم)")}</label>
          <input
            type="number"
            inputMode="decimal"
            min={WEIGHT_MIN}
            max={WEIGHT_MAX}
            value={answers.weight}
            onChange={(e) => set("weight", e.target.value)}
            style={field}
            aria-label={tx("الوزن (كجم)")}
          />
          {assessment.outOfRange && (
            <p className="pc-hint" style={{ marginTop: 8 }}>{tx("وزنك برّه المدى المعتاد. يفضل تراجع مختص قبل ما تبدأ.")}{" "}<Link to="/professionals">{tx("شوف الدكاترة ←")}</Link></p>
          )}
          {error && <p role="alert" style={{ color: "var(--danger)", fontSize: 13, marginTop: 8 }}>{error}</p>}
          <div style={row}>
            <button type="button" className="btn btn-primary" onClick={nextStep}>{tx("التالي")}</button>
            <button type="button" className="btn" onClick={skip}>{tx("بعدين")}</button>
          </div>
        </section>
      ) : step === 1 ? (
        <section className="glass" style={card}>
          <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{tx("نشاطك اليومي")}</h2>
          <p className="pc-hint" style={{ marginBottom: 10 }}>{tx("نشاطك المعتاد، مش أحسن يوم. ده اللي بيحدد كام يوم في الأسبوع يناسبك.")}</p>
          <div role="group" aria-label={tx("نشاطك اليومي")} style={{ display: "grid", gap: 8 }}>
            {STARTER_ACTIVITIES.map(([key, label]) => (
              <label
                key={key}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, border: "1px solid " + (answers.activity === key ? "var(--accent-text)" : "var(--border-soft)"), cursor: "pointer" }}
              >
                <input type="radio" name="starter-activity" value={key} checked={answers.activity === key} onChange={() => set("activity", key)} />
                <span style={{ fontSize: 13.5 }}>{tx(label)}</span>
              </label>
            ))}
          </div>
          <div style={{ marginTop: 14 }}>{medical}</div>
          {error && <p role="alert" style={{ color: "var(--danger)", fontSize: 13, marginTop: 8 }}>{error}</p>}
          <div style={row}>
            <button type="button" className="btn btn-primary" onClick={nextStep}>{tx("التالي")}</button>
            <button type="button" className="btn" onClick={() => setStep(0)}>{tx("السابق")}</button>
            <button type="button" className="btn" onClick={skip}>{tx("بعدين")}</button>
          </div>
        </section>
      ) : assessment.error === "specialist" ? (
        <section className="glass" style={card} data-testid="starter-specialist">
          <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{tx("الحالة دي محتاجة مختص")}</h2>
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 8px" }}>{tx("مش هنطلعلك برنامج تلقائي مع الحالة اللي ذكرتها. اتكلم مع دكتور أو مدرب مؤهل يظبطلك اللي يناسبك.")}</p>
          <div style={row}>
            <Link to="/professionals" className="btn btn-primary" style={{ textDecoration: "none" }}>{tx("شوف المدربين والدكاترة ←")}</Link>
            <button type="button" className="btn" onClick={() => setStep(1)}>{tx("السابق")}</button>
          </div>
        </section>
      ) : (
        <section className="glass" style={card} data-testid="starter-review">
          <div style={{ fontSize: 12, color: "var(--text-dim)", fontWeight: 700 }}>{tx("البرنامج المقترح")}</div>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "4px 0" }}>{shown ? shown.name : ""}</h2>
          {shown && <div style={{ fontSize: 12.5, color: "var(--text-dim)", marginBottom: 8 }}>{shown.level} · {shown.daysPerWeek}</div>}
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 8px" }}>{tx("الاختيار ده مبني على نشاطك وعدد الأيام اللي تقدر تلتزم بيها. البرامج نفسها مبنية على مراجعات التكرار والحجم، ومصادرها في مكتبة العلم.")}</p>
          {shown && shown.desc && <p style={{ fontSize: 12.5, lineHeight: 1.7, color: "var(--text-dim)", margin: "0 0 8px" }}>{shown.desc}</p>}
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, lineHeight: 1.6 }}>
            <input type="checkbox" checked={!!answers.ack} onChange={(e) => set("ack", e.target.checked)} style={{ marginTop: 3 }} />
            <span>{tx("فاهم إن ده برنامج بداية عام مش خطة علاجية ولا بديل عن مدرب أو دكتور، وإني أقدر أعدّله في أي وقت.")}</span>
          </label>
          {error && <p role="alert" style={{ color: "var(--danger)", fontSize: 13, marginTop: 8 }}>{error}</p>}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={apply}>{tx("طبّق البرنامج")}</button>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setStep(1)}>{tx("السابق")}</button>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={skip}>{tx("بعدين")}</button>
            </div>
          </div>
          <p className="pc-hint" style={{ marginTop: 10 }}>{tx("ده نقطة بداية تقدر تعدّلها، مش برنامج مقفول.")}</p>
        </section>
      )}

      <p className="pc-hint">
        <Link to="/science" style={{ textDecoration: "none", color: "var(--accent-text)", fontWeight: 700 }}>{tx("مكتبة العلم: مصادر البرامج ←")}</Link>
      </p>
    </>
  );
}
