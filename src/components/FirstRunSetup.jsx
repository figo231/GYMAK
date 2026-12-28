// The first-run setup: three questions (goal, weight, level) and the account
// lands on a ready plan, not an empty screen. It is the same screen whether it
// runs as the full-screen first open or from حسابي ← برنامج البداية.
//
// Skippable at every step. Answers stay on this device. A program a coach sent
// that is already running is never replaced here.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { GOAL_MODES } from "../lib/goalModes";
import Store from "../lib/store/gymakStore";
import { programDisplay } from "../lib/i18n/programsEn";
import { isEn } from "../lib/i18n/lang";
import { tx, txf } from "../lib/i18n/tx";
import {
  STARTER_DEFAULTS, STARTER_LEVELS, WEIGHT_MAX, WEIGHT_MIN,
  starterAssessment, starterGoals, validWeight,
} from "../lib/starterProgram";
import { loadStarterSetup, saveStarterSetup } from "../lib/starterProgramDraft";
import "./firstRun.css";

const GOAL_EN = { bulk: "Build muscle", cut: "Cut", tone: "Tone", glutes: "Glutes", recomp: "Recomp" };
const LEVEL_EN = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };

export default function FirstRunSetup({ owner, onDone, embedded = false, initialStatus = null }) {
  const gender = Store.getProfile().gender === "female" ? "female" : "male";
  const [saved] = useState(() => (owner ? loadStarterSetup(owner, localStorage, gender) : null));
  const [answers, setAnswers] = useState(() => ({ ...STARTER_DEFAULTS, ...((saved && !saved.legacy && saved.answers) || {}) }));
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState(initialStatus || (saved && !saved.legacy ? saved.status : "draft"));
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const goals = useMemo(() => starterGoals(gender), [gender]);
  const programs = useMemo(() => Store.getPrograms(), []);

  function persist(patch) {
    if (!owner) return;
    const next = { answers, step, status, programId: result ? result.programId : null, ...patch };
    try { saveStarterSetup(owner, next, localStorage, gender); } catch { /* storage full: the answers simply do not survive a reload */ }
  }

  function skip() {
    persist({ status: status === "done" ? "done" : "asked" });
    onDone && onDone({ skipped: true });
  }

  function chooseGoal(goal) {
    setError("");
    setAnswers((a) => ({ ...a, goal }));
    persist({ answers: { ...answers, goal }, step: 1, status: "draft" });
    setStep(1);
  }

  function submitWeight() {
    if (!validWeight(answers.weight)) { setError(tx("اكتب وزنك بالكيلو. لازم يكون بين 25 و 250.")); return; }
    setError("");
    persist({ answers, step: 2, status: "draft" });
    setStep(2);
  }

  function chooseLevel(level) {
    const nextAnswers = { ...answers, level };
    setAnswers(nextAnswers);
    const a = starterAssessment(nextAnswers, gender, programs);
    if (a.error === "invalid") { setError(tx("راجع إجاباتك وجرّب تاني.")); return; }
    if (a.error === "specialist") {
      setStatus("specialist");
      persist({ answers: nextAnswers, step: 2, status: "specialist" });
      return;
    }
    // The plan is applied here, not after another confirmation screen: three
    // answers in, a real program out. The weight answer stays on this device
    // (like the old starter): it is validated, never uploaded as a weigh-in, so
    // the "not sent to the server" line on the weight step stays true.
    try {
      Store.setGoalMode(nextAnswers.goal);
      Store.applyProgram(a.programId);
    } catch {
      setError(tx("مقدرناش نطبّق البرنامج. جرّب تاني."));
      return;
    }
    setResult(a);
    setStatus("done");
    persist({ answers: nextAnswers, step: 2, status: "done", programId: a.programId });
    setError("");
  }

  const back = () => { setError(""); setStep((s) => Math.max(0, s - 1)); };
  const shown = result ? programDisplay(result.program) : null;
  const firstDay = result ? (Store.getProgramDays(result.programId)[0] || null) : null;

  const body = (
    <div className={"fr-card" + (embedded ? " fr-embedded" : "")}>
      {!embedded && (
        <button type="button" className="fr-skip" onClick={skip}>{tx("تخطي")}</button>
      )}
      <div className="fr-progress" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className={"fr-pip" + (status === "done" || status === "specialist" ? " on" : i <= step ? " on" : "")} />)}
      </div>

      {status === "done" && result ? (
        <section data-testid="first-run-ready">
          <div className="fr-eyebrow">{tx("برنامجك جاهز")}</div>
          <h1 className="fr-title">{shown ? shown.name : ""}</h1>
          <p className="fr-sub">{shown ? [shown.level, shown.daysPerWeek].filter(Boolean).join(" · ") : ""}</p>
          {firstDay && (
            <div className="fr-plan-day">
              <span>{tx("أول يوم")}</span>
              <b>{firstDay.title}</b>
              <small>{txf(`{0} تمارين`, [firstDay.exercises.length])}</small>
            </div>
          )}
          <p className="fr-note">{tx("ده برنامج بداية عام، مش خطة علاجية ولا بديل عن مدرب أو دكتور، وتقدر تعدّله أو تغيّره في أي وقت.")}</p>
          {result.outOfRange && <p className="fr-warn">{tx("وزنك برّه المدى المعتاد. يفضل تراجع مختص قبل ما تبدأ.")}</p>}
          <button type="button" className="fr-cta" data-testid="first-run-continue" onClick={() => onDone && onDone({ done: true, programId: result.programId })}>{tx("يلا نبدأ")}</button>
        </section>
      ) : status === "specialist" ? (
        <section data-testid="first-run-specialist">
          <div className="fr-eyebrow">{tx("خطوة كمان")}</div>
          <h1 className="fr-title">{tx("الحالة دي محتاجة مختص")}</h1>
          <p className="fr-sub">{tx("مش هنطلعلك برنامج تلقائي مع الحالة اللي ذكرتها. اتكلم مع دكتور أو مدرب مؤهل يظبطلك اللي يناسبك.")}</p>
          <Link to="/professionals" className="fr-cta" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }} onClick={() => onDone && onDone({ specialist: true })}>{tx("شوف المدربين والدكاترة ←")}</Link>
          <button type="button" className="fr-back" onClick={back}>{tx("السابق")}</button>
        </section>
      ) : step === 0 ? (
        <section data-testid="first-run-goal">
          <div className="fr-eyebrow">{tx("خطوة 1 من 3")}</div>
          <h1 className="fr-title">{tx("هدفك إيه؟")}</h1>
          <p className="fr-sub">{tx("ده اللي بيحدد نوع البرنامج والسعرات. تقدر تغيّره في أي وقت.")}</p>
          <div className="fr-choices">
            {goals.map((k) => (
              <button key={k} type="button" className="fr-choice" aria-pressed={answers.goal === k} onClick={() => chooseGoal(k)}>
                <b>{isEn() && GOAL_EN[k] ? GOAL_EN[k] : tx(GOAL_MODES[k].label)}</b>
                <small>{tx(GOAL_MODES[k].tip)}</small>
              </button>
            ))}
          </div>
          {error && <p className="fr-err" role="alert">{error}</p>}
        </section>
      ) : step === 1 ? (
        <section data-testid="first-run-weight">
          <div className="fr-eyebrow">{tx("خطوة 2 من 3")}</div>
          <h1 className="fr-title">{tx("وزنك كام؟")}</h1>
          <p className="fr-sub">{tx("بيتحفظ على جهازك بس، ومش بيتبعت للسيرفر ولا بيظهر لحد.")}</p>
          <label className="fr-label" htmlFor="fr-weight">{tx("الوزن (كجم)")}</label>
          <input
            id="fr-weight"
            className="fr-input"
            type="number"
            inputMode="decimal"
            min={WEIGHT_MIN}
            max={WEIGHT_MAX}
            value={answers.weight}
            onChange={(e) => { setAnswers((a) => ({ ...a, weight: e.target.value })); setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") submitWeight(); }}
          />
          {error && <p className="fr-err" role="alert">{error}</p>}
          <button type="button" className="fr-cta" onClick={submitWeight}>{tx("التالي")}</button>
          <button type="button" className="fr-back" onClick={back}>{tx("السابق")}</button>
        </section>
      ) : (
        <section data-testid="first-run-level">
          <div className="fr-eyebrow">{tx("خطوة 3 من 3")}</div>
          <h1 className="fr-title">{tx("مستواك إيه؟")}</h1>
          <p className="fr-sub">{tx("اختار اللي يشبهك دلوقتي، مش اللي نفسك تكون عليه. البرنامج بيتظبط على قد اختيارك.")}</p>
          <div className="fr-choices">
            {STARTER_LEVELS.map(([k, label]) => (
              <button key={k} type="button" className="fr-choice fr-choice-row" aria-pressed={answers.level === k} onClick={() => chooseLevel(k)}>
                <b>{isEn() && LEVEL_EN[k] ? LEVEL_EN[k] : tx(label)}</b>
              </button>
            ))}
          </div>
          <label className="fr-medical">
            <input type="checkbox" checked={!!answers.medical} onChange={(e) => setAnswers((a) => ({ ...a, medical: e.target.checked }))} />
            <span>{tx("حمل أو رضاعة، حالة طبية أو أدوية، إصابة أو عملية جراحية، أو تاريخ اضطراب أكل")}</span>
          </label>
          {answers.medical && <p className="fr-note">{tx("لو أي ده ينطبق عليك، هنوجّهك لمختص بدل ما نطلع برنامج تلقائي.")}</p>}
          {error && <p className="fr-err" role="alert">{error}</p>}
          <button type="button" className="fr-back" onClick={back}>{tx("السابق")}</button>
        </section>
      )}
    </div>
  );

  if (embedded) return body;
  return (
    <div className="fr-screen" role="dialog" aria-modal="true" aria-label={tx("برنامج البداية")} dir={isEn() ? "ltr" : "rtl"}>
      {body}
    </div>
  );
}
