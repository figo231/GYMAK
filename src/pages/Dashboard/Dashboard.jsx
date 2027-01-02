import AvatarImage from "../../components/AvatarImage";
import { parseNumberInput } from "../../lib/numInput";
import HomeSection from "../../components/HomeSection";
import LineIcon from "../../components/LineIcon";
import GxIcon from "../../components/brand/GxIcon";
import "./dashboard25.css";
import "../../styles/unslop-home.css";
import { getLang } from "../../lib/i18n/lang";
import { useMemo, useState } from "react";
import { localISO } from "../../lib/dateKey";
import { Link, useNavigate } from "react-router-dom";
import Store from "../../lib/store/gymakStore";
import { fmt } from "../../lib/format";
import { usePrompt } from "../../hooks/useDialog";
import { useToast } from "../../hooks/useToast";
import { HEIGHT_RANGE, GOAL_RANGE_KG, validHeight, validGoalKg, bmiCategory, goalWeightWarning, xpToNext, exercisesWord } from "../../lib/profileLogic";
import { buzz } from "../../lib/haptics";
import { getWater } from "../../lib/water/water";
import { sparkPoints, heroState, parseWeightForm, relDayAr, weightChangeView, streakAtRisk, logUnitText, logLoadText } from "../../lib/homeLogic";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import WeightLogSheet from "./WeightLogSheet";
import WaterCard from "./WaterCard";
import ChallengeCard from "./ChallengeCard";
import TipCard from "./TipCard";
import WeeklyReportCard from "./WeeklyReportCard";
import ShareCardSheet from "../Profile/ShareCardSheet";
import { todayWorkoutCardData } from "../../lib/share/shareCard";
import { pickExerciseOfTheDay, unitLabel } from "../../lib/exerciseMeta";
import { pickQuickWorkout, quickWorkoutMinutes } from "../../lib/quickWorkout";
import { daysSinceLastWorkout } from "../../lib/push/inactivity";
import { loadStarterSetup } from "../../lib/starterProgramDraft";
import "../../components/firstRun.css";
import { tx, txf } from "../../lib/i18n/tx";
import { dayTitleEn } from "../../lib/i18n/programsEn";

const press = (fn) => ({ role: "button", tabIndex: 0, onClick: fn, onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(e); } } });
// The screen's signature: one chalk stroke per exercise, filled when it is done.
function ChalkTally({ total, done }) {
  const n = Math.min(Math.max(total, 0), 8);
  return (
    <div className="chalk-tally" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => <i key={i} className={i < done ? "on" : ""} />)}
    </div>
  );
}

const DAY_LETTERS = [tx("ح"), tx("ن"), tx("ث"), tx("ر"), tx("خ"), tx("ج"), tx("س")]; // Sun..Sat


export default function Dashboard() {
  const [version, refresh] = useStoreVersion();
  const promptAsync = usePrompt();
  const toast = useToast();
  const navigate = useNavigate();
  const [showWeightSheet, setShowWeightSheet] = useState(false);
  const [shareToday, setShareToday] = useState(null);
  const kcalToday = useMemo(() => Store.getTodayFoodLog().totalKcal, [version]);
  const kcalTarget = useMemo(() => Store.getDailyCalorieTarget(), [version]);

  const data = useMemo(() => {
    const profile = Store.getProfile();
    return {
      profile,
      latest: Store.getLatestWeight(),
      diffInfo: Store.getWeightDiffVsLastWeek(),
      streak: Store.getStreak(),
      nutritionStreak: Store.getNutritionStreak(),
      nutritionWeek: Store.getNutritionWeek(),
      best: Store.getBestStreak(),
      week: Store.getLast7DaysStatus(),
      goal: Store.getGoalWeight(),
      monthDiff: Store.getWeightDiffOverDays(30),
      bodyFat: Store.getLatestBodyFat(),
      hasProgram: !!Store.getActiveProgram(),
      spark: Store.getWeightHistory(7).map((w) => Store.toDisplayWeight(w.weight)),
      setsToday: Store.getSetsInRange(1),
      bmi: Store.getBMI(),
      recent: Store.getRecentExerciseLogs(3),
      todayList: Store.getTodayPlanIds().map((id) => Store.getExerciseById(id)).filter(Boolean).map((ex) => ({ ex, done: Store.isLoggedToday(ex.id) })),
      eotd: (() => {
        const prog = Store.getActiveProgram();
        return pickExerciseOfTheDay({
          dateISO: Store.getTodayKey(),
          programDays: prog ? Store.getProgramDays(prog.id) : null,
          exercises: Store.getExercises(),
        });
      })(),
    };
  }, [version]);

  const { profile, latest, diffInfo, streak, best, week, goal, monthDiff, bmi, recent, todayList, eotd, bodyFat, hasProgram, spark, setsToday, nutritionStreak, nutritionWeek } = data;

  async function handleBMIClick() {
    const current = Store.getProfile().heightCm;
    const val = await promptAsync({ title: tx("اكتب طولك بالسنتيمتر (لحساب BMI):"), inputType: "number", defaultValue: current || "" });
    if (val === null || val === undefined || val === "") return;
    const n = parseNumberInput(val);
    if (!validHeight(n)) { toast(txf(`الطول لازم يكون بين {0} و {1} سم.`, [HEIGHT_RANGE[0], HEIGHT_RANGE[1]])); return; }
    Store.setHeight(n); refresh();
  }

  async function handleGoalClick() {
    const currentKg = Store.getGoalWeight();
    const currentDisp = currentKg != null ? Store.toDisplayWeight(currentKg) : "";
    const val = await promptAsync({ title: txf(`اكتب وزنك المستهدف ({0}):`, [Store.unitLabel()]), inputType: "number", defaultValue: currentDisp });
    if (val === null || val === undefined || val === "") return;
    const kg = Store.fromDisplayWeight(parseNumberInput(val));
    if (!validGoalKg(kg)) { toast(txf(`الوزن المستهدف لازم يكون بين {0} و {1} كجم.`, [GOAL_RANGE_KG[0], GOAL_RANGE_KG[1]])); return; }
    Store.setGoalWeight(kg); refresh();
    { const w = goalWeightWarning(kg, Store.getProfile().heightCm); if (w) toast(w); }
  }

  // Returns an error string for the sheet, or null when saved.
  function handleWeightSave(form) {
    const r = parseWeightForm(form, (v) => Store.fromDisplayWeight(v));
    if (!r.ok) return r.error;
    const res = Store.saveWeight(r.kg, r.bodyFat, r.date);
    if (!res.ok) return tx("مقدرناش نحفظ الوزن. راجع الأرقام.");
    setShowWeightSheet(false);
    refresh();
    buzz(12);
    toast(tx("اتسجّل الوزن"), { action: { label: tx("تراجع"), onClick: () => { Store.undoSaveWeight(res); refresh(); } }, duration: 5000 });
    return null;
  }

  const unit = Store.unitLabel();
  const weekView = weightChangeView(diffInfo, { goal, toDisplay: Store.toDisplayWeight.bind(Store), unit, window: 7 });
  const monthView = weightChangeView(monthDiff, { goal, toDisplay: Store.toDisplayWeight.bind(Store), unit, window: 30 });
  const toneColor = (tone) => (tone === "good" ? "var(--success)" : tone === "bad" ? "var(--danger)" : undefined);
  const xp = xpToNext(profile);
  const atRisk = streakAtRisk(streak, week);
  const today = localISO();
  const todayTitle = new Intl.DateTimeFormat(getLang() === "en" ? "en-GB" : "ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const bmiCat = bmiCategory(bmi);
  const trainedToday = !!(week[week.length - 1] && week[week.length - 1].done);
  const hero = heroState({ trainedToday, todayList, eotd, streak });
  const sparkG = sparkPoints(spark);
  const water = getWater();
  const waterPct = Math.min(100, Math.round((water.ml / water.goal) * 100));
  const doneCount = todayList.filter((x) => x.done).length;
  const tallyTotal = hero.total || (hero.exercises ? hero.exercises.length : 0) || todayList.length || 0;
  const tallyDone = hero.kind === "done" ? tallyTotal : doneCount;
  const awayDays = daysSinceLastWorkout(Store.getRawStateForSync().workoutDays);
  // Day two after the plan was set and nothing logged yet: the same "your plan
  // is waiting" nudge the phone notification carries, for whoever is on the web
  // or opened the app before it fired.
  const starterNudge = (() => {
    const owner = (() => { try { return localStorage.getItem("gymak_local_data_owner_v1"); } catch { return null; } })();
    if (!owner) return null;
    const setup = loadStarterSetup(owner, localStorage, profile.gender === "female" ? "female" : "male");
    if (!setup || setup.status !== "done" || !setup.programId) return null;
    const days = Store.getRawStateForSync().workoutDays || [];
    if (days.length) return null;
    if (!setup.updatedAt) return null;
    const setOn = localISO(new Date(setup.updatedAt));
    return setOn < today ? setup : null;
  })();
  // One tap starts the whole session in workout mode. An open session is
  // resumed instead of starting a second one, and nothing opens an exercise page.
  const startSession = (title, exercises) => {
    try {
      const open = Store.getWorkoutSession();
      if (open?.status === "active") { navigate("/workout"); return; }
      Store.startWorkoutSession(title, exercises);
      refresh();
      navigate("/workout");
    } catch {
      toast(tx("مقدرناش نبدأ التمرين. راجع مساحة الجهاز وجرّب تاني."));
    }
  };
  const startQuick10 = () => {
    const picked = pickQuickWorkout(Store.getExercises(), Store.getTodayKey(), 3);
    if (!picked.length) { toast(tx("ضيف تمارين الأول من صفحة التمارين.")); return; }
    Store.addManyToTodayPlan(picked.map((e) => e.id));
    startSession(tx("تمرين سريع"), picked);
  };
  const startSuggested = () => {
    Store.addManyToTodayPlan(hero.exercises.map((e) => e.id));
    startSession(dayTitleEn(hero.title), hero.exercises);
  };

  return (
    <div className="home gx-home">
      <div className="header gx-top">
        <div className="avatar-wrap">
          <div className="avatar-ring"><AvatarImage src={profile.avatar || "/avatar-default.svg"} alt={tx("صورتي")} /></div>
          <div className="level-badge">Lv. {profile.level}</div>
        </div>
        <div className="header-info">
          <p className="header-name gx-greet"><b>{todayTitle}</b><span className="gx-hello">{tx("أهلاً،")} {profile.name || tx("بطل الجيم")}</span></p>
          <p className="header-sub">
            <span><bdi dir="ltr">{fmt(profile.xp)} / {fmt(profile.xpNext)} XP</bdi></span>
            <span style={{ color: "var(--text-dim)" }}>·</span>
            <span>{xp.capped ? tx("وصلت سقف الـXP النهارده") : txf(`فاضل {0} {1} للمستوى {2}`, [xp.exercises, exercisesWord(xp.exercises), xp.nextLevel])}</span>
          </p>
          <div className="xp-track"><div className="xp-fill" style={{ width: `${Math.min(100, (profile.xp / profile.xpNext) * 100)}%` }} /></div>
        </div>
        <Link to="/profile?notif=1" className="header-icon-btn gx-bell" aria-label={tx("الإشعارات وإعداداتها")} style={{ textDecoration: "none", position: "relative" }}>
          <GxIcon name="bell" size={19} />
        </Link>
      </div>

      <div
        className={"glass hero gx-hero" + (hero.kind === "done" ? " is-done" : "") + (hero.kind === "done" ? "" : " tap")}
        data-testid="hero"
        {...(hero.kind === "done" ? {} : press(() => navigate("/programs")))}
        aria-label={hero.kind === "done" ? undefined : tx("تفاصيل برنامجك")}
      >
        <div className="gx-hero-bg" aria-hidden="true"><span className="gx-hero-lattice" /><span className="gx-hero-orb" /><span className="gx-hero-slash" /></div>
        <div className="gx-hero-body">
        <div className="hero-eyebrow">{hero.kind === "done" ? tx("تمرين النهارده") : hero.kind === "plan" ? tx("خطة النهارده") : hero.kind === "suggest" ? tx("مقترح النهارده") : tx("ابدأ")}</div>
        {hero.kind === "done" && (<>
          <div className="hero-title"><GxIcon name="check" size={24} strokeWidth={2.6} />{tx("خلصت النهارده")}</div>
          <div className="hero-sub">{streak > 0 ? txf(`سلسلتك {0} {1}. ارتاح وارجع بكرة.`, [streak, streak === 1 ? tx("يوم") : streak === 2 ? tx("يومين") : streak <= 10 ? tx("أيام") : tx("يوم")]) : tx("ارتاح وارجع بكرة.")}</div>
          <button type="button" className="btn btn-primary hero-cta" data-testid="share-today" onClick={() => setShareToday(todayWorkoutCardData({ done: doneCount, sets: Store.getSetsInRange(1), tonnage: Store.getTonnage(1) }, Store.unitLabel(), (x) => Store.toDisplayWeight(x)))}>{tx("شارك تمرينك")}</button>
          <Link to="/exercises" className="btn btn-secondary hero-cta">{tx("سجّل تمرين تاني")}</Link>
        </>)}
        {hero.kind === "plan" && (<>
          <div className="hero-title">{hero.total} {exercisesWord(hero.total)} {tx("النهارده")}</div>
          <div className="hero-sub">{hero.done} {tx("من")} {hero.total} {tx("خلصوا. الجاي:")} {hero.next.name}</div>
          <div className="hero-track" role="progressbar" aria-valuemin={0} aria-valuemax={hero.total} aria-valuenow={hero.done}><div style={{ width: `${(hero.done / hero.total) * 100}%` }} /></div>
        </>)}
        {hero.kind === "suggest" && (<>
          <div className="hero-title">{dayTitleEn(hero.title)}</div>
          <div className="hero-sub">{hero.exercises.length} {exercisesWord(hero.exercises.length)} {tx("مقترحة. الأول:")} {hero.exercises[0].name}</div>
        </>)}
        {hero.kind === "empty" && (<>
          <div className="hero-title">{tx("اختار تمرينك")}</div>
          <div className="hero-sub">{tx("ابدأ بتمرين واحد النهارده، وسلسلتك تبدأ.")}</div>
        </>)}
        {tallyTotal > 0 && <ChalkTally total={tallyTotal} done={tallyDone} />}
        </div>
      </div>

      {/* The one primary action of the home: full width, always here while
          today is not logged. The card above is information only (it opens the
          program), so there is never a second start button to choose between. */}
      {!trainedToday && (
        <button type="button" className="start-today-cta" data-testid="start-today" onClick={() => {
          if (todayList.length) { startSession(tx("تمرين النهاردة"), todayList.map((x) => x.ex)); return; }
          if (hero.kind === "suggest") { startSuggested(); return; }
          navigate("/exercises");
        }}>
          <GxIcon name="dumbbell" size={20} />{tx("ابدأ تمرين النهاردة")}
        </button>
      )}

      {starterNudge && !trainedToday && (
        <div className="glass comeback-card" data-testid="starter-nudge">
          <b>{tx("برنامجك مستنيك")}</b>
          <span>{tx("لسه ما سجلتش أول تمرين. 20 دقيقة تكفي تبدأ، والبرنامج محفوظ زي ما هو.")}</span>
        </div>
      )}

      {awayDays != null && awayDays >= 3 && !trainedToday && (
        <div className="glass comeback-card" data-testid="comeback-card">
          <b>{txf("وحشتنا. عدّى {0} أيام من غير تمرين", [awayDays])}</b>
          <span>{tx("10 دقايق بس تكفي ترجّع الإيقاع. تمرين سريع من غير تفكير.")}</span>
          <button type="button" className="btn btn-primary" onClick={startQuick10}>{tx("تمرين سريع · 10 دقايق")}</button>
        </div>
      )}

      {hero.kind !== "done" && !(awayDays != null && awayDays >= 3) && (
        <button type="button" className="glass quick-workout-btn gx-quick" data-testid="quick-workout"
          onClick={() => {
            const picked = pickQuickWorkout(Store.getExercises(), Store.getTodayKey());
            if (!picked.length) { toast(tx("ضيف تمارين الأول من صفحة التمارين.")); return; }
            Store.addManyToTodayPlan(picked.map((e) => e.id));
            buzz(15);
            toast(txf(`جهزت لك تمرين سريع: {0} تمارين، حوالي {1} دقيقة ⚡`, [picked.length, quickWorkoutMinutes(picked)]));
            refresh();
          }}>
          <GxIcon name="bolt" size={18} />{tx("تمرين سريع · 15–20 دقيقة")}
        </button>
      )}

      <div className="today-strip gx-strip" data-testid="today-strip">
        <button type="button" className="ts-item" onClick={() => {const b=document.querySelector('[aria-controls="home-section-daily"]');if(b?.getAttribute('aria-expanded')==='false')b.click();setTimeout(()=>document.querySelector('[data-testid="water-card"]')?.scrollIntoView({behavior:'smooth',block:'center'}),50);}}><GxIcon name="drop" size={16} /><b dir="ltr">{waterPct}%</b><span>{tx("مياه")}</span><i className="gx-strip-bar"><u style={{ width: `${waterPct}%` }} /></i></button>
      </div>

      {recent.length === 0 && !starterNudge && (
        <div className="glass start-card" data-testid="start-card">
          <div className="start-title">{tx("ابدأ في 3 خطوات")}</div>
          {[
            { done: !!latest, text: tx("سجّل وزنك"), onClick: () => setShowWeightSheet(true) },
            { done: !!hasProgram, text: tx("اختار برنامج"), to: "/programs" },
            { done: false, text: tx("سجّل أول تمرين"), to: "/exercises" },
          ].map((s, i) => {
            const inner = (<><span className={"start-n" + (s.done ? " done" : "")}>{s.done ? "✓" : i + 1}</span><span className="start-t">{s.text}</span></>);
            return s.to
              ? <Link key={i} to={s.to} className="start-step">{inner}</Link>
              : <div key={i} className="start-step" {...press(s.onClick)}>{inner}</div>;
          })}
        </div>
      )}

      <div className="gx-cards">
        <Link to="/exercises" className="glass gx-card gx-c-train">
          <span className="gx-card-ic"><GxIcon name="dumbbell" size={20} /></span>
          <span className="gx-card-k">{tx("تمارين")}</span>
          <b className="gx-card-v" dir="ltr">{todayList.length ? `${doneCount}/${todayList.length}` : "0"}</b>
          <span className="gx-card-s">{todayList.length ? tx("تمارين النهارده") : tx("مفيش تمرين النهارده")}</span>
          <span className="gx-card-bar"><i style={{ width: `${todayList.length ? (doneCount / todayList.length) * 100 : 0}%` }} /></span>
        </Link>
        <Link to="/food" className="glass gx-card gx-c-food">
          <span className="gx-card-ic"><GxIcon name="fork" size={20} /></span>
          <span className="gx-card-k">{tx("أكل")}</span>
          <b className="gx-card-v" dir="ltr">{kcalToday}</b>
          <span className="gx-card-s">{tx("سعرات")}</span>
          <span className="gx-card-bar"><i style={{ width: `${Math.min(100, kcalTarget ? (kcalToday / kcalTarget) * 100 : 0)}%` }} /></span>
        </Link>

        <div className="glass weight-card gx-card gx-c-weight">
          <span className="gx-card-ic"><GxIcon name="scale" size={20} /></span>
          <div>
            {latest ? (<>
              <div className="weight-top">
                <span className="weight-num">{Store.toDisplayWeight(latest.weight)}</span>
                <span className="weight-unit">{Store.unitLabel()}</span>
              </div>
              {weekView && (
                <span className={"weight-diff tone-" + weekView.tone} dir="rtl">
                  {weekView.dir !== "flat" && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" style={{ transform: weekView.dir === "up" ? "rotate(180deg)" : "none" }}><path d="M12 4v16M6 14l6 6 6-6" /></svg>}
                  <span>{weekView.text}</span>
                </span>
              )}
              {sparkG && (
                <svg className="spark" viewBox="0 0 84 26" width="84" height="26" role="img" aria-label={tx("آخر أوزانك")} dir="ltr">
                  <path d={sparkG.d} fill="none" stroke="var(--glow-blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx={sparkG.last[0]} cy={sparkG.last[1]} r="2.6" fill="var(--glow-blue)" />
                </svg>
              )}
            </>) : (
              <div className="empty-mini">
                <div className="empty-t">{tx("مفيش وزن مسجّل")}</div>
                <button type="button" className="btn btn-secondary empty-btn" onClick={() => setShowWeightSheet(true)}>{tx("سجّل أول وزن")}</button>
              </div>
            )}
          </div>
          <div className="weight-meta">
            <div className="weight-meta-row"><span>{tx("الدهون")}</span><span className={bodyFat ? "" : "is-empty"}>{bodyFat ? <bdi dir="ltr">{bodyFat.value}%</bdi> : tx("مفيش قياس")}</span></div>
            <div className="weight-meta-row tap" {...press(handleGoalClick)} aria-label={tx("غيّر الوزن المستهدف")}>
              <span>{tx("الهدف")}</span><span className={goal != null ? "" : "is-empty"}>{goal != null ? Store.formatWeight(goal) : tx("حدّد")}</span>
            </div>
          </div>
        </div>

        <Link to="/measurements" className="glass gx-card gx-c-meas">
          <span className="gx-card-ic"><GxIcon name="ruler" size={20} /></span>
          <span className="gx-card-k">{tx("المقاسات")}</span>
          <b className={"gx-card-v" + (bmi == null ? " is-empty" : "")} dir={bmi == null ? undefined : "ltr"}>{bmi != null ? bmi : tx("حدّد طولك")}</b>
          <span className="gx-card-s">{bmi != null ? `BMI · ${bmiCat}` : ""}</span>
          <span className="gx-card-bar"><i style={{ width: `${bmi != null ? Math.max(4, Math.min(100, ((bmi - 15) / 20) * 100)) : 0}%` }} /></span>
        </Link>

        <Link to="/stats" className="glass gx-card gx-c-prog">
          <span className="gx-card-ic"><GxIcon name="trend" size={20} /></span>
          <span className="gx-card-k">{tx("التقدم")}</span>
          <b className="gx-card-v" dir="ltr">{streak}</b>
          <span className="gx-card-s">{streak === 0 ? tx("ابدأ سلسلتك النهارده") : tx("يوم متتالي")}</span>
          <span className="gx-week" aria-hidden="true">
            {week.map((d) => <i key={d.date} className={d.done ? "on" : ""} />)}
          </span>
        </Link>

        <div className="gx-actions">
          <Link to="/exercises" className="glass qa-tile gx-act" style={{ textDecoration: "none" }}>
            <span className="gx-act-ic"><GxIcon name="plus" size={18} /></span>
            <span>{tx("تسجيل تمرين")}</span>
          </Link>
          <div className="glass qa-tile gx-act" style={{ cursor: "pointer" }} {...press(() => setShowWeightSheet(true))}>
            <span className="gx-act-ic"><GxIcon name="scale" size={18} /></span>
            <span>{tx("تسجيل وزن")}</span>
          </div>
        </div>
      </div>

      <HomeSection id="daily" title={tx("متابعة يومك")} subtitle={tx("المياه، التحديات والسلاسل")}>
      <WaterCard />
      <ChallengeCard version={version} />
      <div className={"glass streak-card" + (trainedToday ? " lit" : "")}>
        <div className="streak-flame">
          <svg viewBox="0 0 24 24" width="30" height="30">
            <path fill="currentColor" d="M12 2c1 3-2 4.2-2 7 0 1.7 1.3 3 3 3s3-1.3 3-3c1.5 1.5 2.5 3.6 2.5 5.8 0 3.6-2.9 6.7-6.5 6.7S5.5 19.4 5.5 15.8c0-2.6 1.2-4.4 2.4-6.1C9.2 7.7 10 5.3 12 2Z" />
          </svg>
        </div>
        <div className="streak-body">
          <div className="streak-num-row">
            <span className="streak-num">{streak}</span>
            <span className="streak-label">{streak === 0 ? tx("ابدأ سلسلتك النهارده") : tx("يوم متتالي")}</span>
          </div>
          <div className="streak-week">
            {week.map((d) => {
              const dow = new Date(d.date + "T00:00:00").getDay();
              const isToday = d.date === localISO();
              return <div key={d.date} className={"sw-day" + (d.done ? " on" : "") + (isToday ? " today" : "")} aria-label={txf(`{0}{1}: {2}`, [DAY_LETTERS[dow], isToday ? " (النهارده)" : "", d.done ? tx("اتمرنت") : tx("لا")])}>{DAY_LETTERS[dow]}</div>;
            })}
          </div>
          {atRisk && <div className="streak-warn">{tx("سجّل تمرين النهارده عشان سلسلة الـ")}{streak} {streak === 1 ? tx("يوم") : streak === 2 ? tx("يومين") : streak <= 10 ? tx("أيام") : tx("يوم")} {tx("متتقطعش")}</div>}
        </div>
        <div className="streak-record">
          <span className="rec-num">{best}</span>
          <span className="rec-txt">{tx("أطول سلسلة")}</span>
        </div>
      </div>

      <div className={"glass streak-card food" + (nutritionWeek.at(-1)?.done ? " lit" : "")}>
        <div className="streak-flame" aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><LineIcon name="leaf" size={26}/></div>
        <div className="streak-body">
          <div className="streak-num-row">
            <span className="streak-num">{nutritionStreak}</span>
            <span className="streak-label">{nutritionStreak === 0 ? tx("سجّل أكلك النهارده") : tx("يوم التزام بالأكل")}</span>
          </div>
          <div className="streak-week">
            {nutritionWeek.map((d) => {
              const dow = new Date(d.date + "T00:00:00").getDay();
              const isToday = d.date === localISO();
              return <div key={d.date} className={"sw-day" + (d.done ? " on" : "") + (isToday ? " today" : "")} aria-label={txf(`{0}{1}: {2}`, [DAY_LETTERS[dow], isToday ? " (النهارده)" : "", d.done ? tx("ملتزم") : tx("لا")])}>{DAY_LETTERS[dow]}</div>;
            })}
          </div>
        </div>
      </div>

      </HomeSection>
      <HomeSection id="insights" title={tx("نظرة على تقدمك")} subtitle={tx("تقرير الأسبوع ونصيحة اليوم")}><WeeklyReportCard /><TipCard /></HomeSection>
      <div className="home-body">
      <div className="section-title">
        <h2>{tx("مؤشرات الجسم")}</h2>
        <Link to="/measurements">
          {tx("المقاسات")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
        </Link>
      </div>
      <div className="inbody-grid">
        <div className="glass inbody-card">
          {bodyFat ? (<>
            <span className="inbody-val"><bdi dir="ltr">{bodyFat.value}<small>%</small></bdi></span>
            <div className="inbody-name">{tx("دهون الجسم")}</div>
            <div className="inbody-sub">{txf(`آخر قياس {0}`, [relDayAr(bodyFat.date, today)])}</div>
          </>) : (<>
            <div className="inbody-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M12 3c3 4 5 6.500 5 9.500a5 5 0 0 1-10 0C7 9.500 9 7 12 3Z" /></svg></div>
            <div className="inbody-name">{tx("دهون الجسم")}</div>
            <button type="button" className="inbody-btn" onClick={() => setShowWeightSheet(true)}>{tx("سجّلها")}</button>
          </>)}
        </div>
        <div className="glass inbody-card">
          {!monthView ? (<>
            <div className="inbody-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 17l5-5 4 4 7-8" /></svg></div>
            <div className="inbody-name">{tx("تغيّر الوزن")}</div>
            <button type="button" className="inbody-btn" onClick={() => setShowWeightSheet(true)}>{tx("سجّل وزنين")}</button>
          </>) : (<>
          <span className="inbody-val" style={{ color: toneColor(monthView.tone) }} dir="ltr">
            {monthView && monthView.dir !== "flat" && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" style={{ transform: monthView.dir === "up" ? "rotate(180deg)" : "none" }}><path d="M12 4v16M6 14l6 6 6-6" /></svg>
            )}
            {monthView ? <>{monthView.diff > 0 ? "+" : ""}{monthView.diff}<small>{unit}</small></> : <span className="pol-empty">{tx("مفيش")}</span>}
          </span>
          <div className="inbody-name">{monthView.label === "الشهر" ? tx("تغيّر الشهر") : txf(`تغيّر {0}`, [monthView.label])}</div>
          </>)}
        </div>
        <div className="glass inbody-card tap" {...press(handleBMIClick)} aria-label={tx("BMI، دوس لتحديد طولك")}>
          {bmi != null ? (<>
            <span className="inbody-val">{bmi}</span>
            <div className="inbody-name">BMI</div>
            <div className="inbody-sub">{txf(`{0} · {1} سم`, [bmiCat, Store.getProfile().heightCm])}</div>
          </>) : (<>
            <div className="inbody-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" /></svg></div>
            <div className="inbody-name">BMI</div>
            <span className="inbody-btn">{tx("حدّد طولك")}</span>
          </>)}
        </div>
      </div>
      </div>

      {todayList.length > 0 && (
        <div className="home-plan">
          <div className="section-title"><h2>{tx("تمارين النهارده")}</h2></div>
          <div className="glass" style={{ padding: "4px 14px", marginBottom: 12 }}>
            {todayList.map(({ ex, done }) => (
              <div className="today-row" key={ex.id}>
                <Link to={`/exercise/${encodeURIComponent(ex.id)}`} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit", flex: 1, minWidth: 0 }}>
                  <span className={"today-check" + (done ? " done pop" : "")} aria-label={done ? tx("اتسجل") : tx("لسه")}>
                    {done && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="plan-name">{ex.name}</div>
                    <div className="plan-sub">{ex.muscleLabel} · <bdi dir="ltr">{ex.sets}×{ex.reps}</bdi> {unitLabel(ex)}</div>
                  </div>
                </Link>
                <button type="button" className="today-x" aria-label={txf(`شيل {0} من تمارين النهارده`, [ex.name])} onClick={() => { Store.toggleTodayPlan(ex.id); refresh(); }}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="home-last">
      <div className="section-title">
        <h2>{tx("آخر تمرين مسجّل")}</h2>
        <Link to="/exercises">
          {tx("عرض الكل")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
        </Link>
      </div>
      <div className="glass" style={{ padding: "6px 14px" }}>
        {!recent.length ? (
          <div className="empty-mini wide">
            <div className="empty-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7v10M18 7v10M2 10v4M22 10v4M6 12h12" /></svg></div>
            <div className="empty-t">{tx("مفيش تمارين مسجّلة")}</div>
            <Link to="/exercises" className="btn btn-secondary empty-btn">{tx("سجّل أول تمرين")}</Link>
          </div>
        ) : (
          recent.map((r, i) => (
            <div className="plan-row" key={i}>
              <div className="plan-info">
                <div className="plan-icon-chip" style={{ background: "rgba(var(--ink), 0.055)", border: "1px solid var(--border-soft)" }}>
                  <span className={`muscle-dot ${r.muscle}`} />
                </div>
                <div>
                  <div className="plan-name">{r.name}</div>
                  <div className="plan-sub">{relDayAr(r.date, today)} · {r.muscleLabel} · <bdi dir="ltr">{r.sets}×{r.reps}</bdi> {logUnitText(r)}</div>
                </div>
              </div>
              <span className="plan-weight">{logLoadText(r, (w) => Store.formatWeight(w))}</span>
            </div>
          ))
        )}
      </div>
      </div>

      {shareToday && <ShareCardSheet data={shareToday} name={profile.name} onClose={() => setShareToday(null)} />}
      {showWeightSheet && (
        <WeightLogSheet
          initialWeight={latest ? Store.toDisplayWeight(latest.weight) : ""}
          lastBodyFat={bodyFat ? bodyFat.value : null}
          unitLabel={Store.unitLabel()}
          onClose={() => setShowWeightSheet(false)}
          onSave={handleWeightSave}
        />
      )}
    </div>
  );
}
