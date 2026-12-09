import OwnerGenderSwitch, { ownerSectionMatches } from "../../components/OwnerGenderSwitch";
import { useEffect, useMemo, useState } from "react";
import { dayTitleEn } from "../../lib/i18n/programsEn";
import { Link } from "react-router-dom";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import { useConfirm } from "../../hooks/useDialog";
import { buzz } from "../../lib/haptics";
import Store from "../../lib/store/gymakStore";
import { useI18n } from "../../hooks/useI18n";
import SectionNav from "../../components/layout/SectionNav";
import { programLink, programIdFromSearch, shareText } from "../../lib/shareLink";
import ProgramDetailSheet from "./ProgramDetailSheet";
import ProgramBuilder from "./ProgramBuilder";
import { tx, txf } from "../../lib/i18n/tx";
import { programDisplay } from "../../lib/i18n/programsEn";
import { EQUIPMENT_CHOICES } from "../../lib/equipment";
import { EN } from "../../lib/i18n/en";
import { EN_EXTRA } from "../../lib/i18n/enExtra";
import { getLang } from "../../lib/i18n/lang";

const GOALS = [["all", tx("الكل")], ["bulk", tx("تضخيم")], ["cut", tx("تنشيف")], ["strength", tx("قوة")], ["fitness", tx("لياقة")], ["cardio", tx("كارديو")]];
const GOAL_LABEL = Object.fromEntries(GOALS);
const LEVEL_CLASS = { "مبتدئ": "lvl-beginner", "متوسط": "lvl-inter", "متقدم": "lvl-advanced" };
const LEVEL_BARS = { "مبتدئ": 1, "متوسط": 2, "متقدم": 3 };

function LevelMeter({ level }) {
  const filled = LEVEL_BARS[level] || 1;
  return (
    <div className="level-meter" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className={"level-bar" + (i <= filled ? " on" : "")} style={{ height: 6 + i * 4 }} />
      ))}
    </div>
  );
}


// What the gym has, said once. The ready-made programs are built from it, so the
// choices sit right above the list they change. Bodyweight is always available.
function EquipmentStrip({ value, onChange }) {
  const picked = value || [];
  const started = value !== null;
  // tx() re-reads and re-parses the persisted state on every call and the strip
  // draws eight strings, so read the language once and resolve the labels from
  // the same dictionaries and fallbacks tx() uses. One parse per render.
  const { lang: uiLang } = useI18n();
  const lang = uiLang || (getLang() === "en" ? "en" : "ar");
  const labels = useMemo(() => {
    const en = lang === "en";
    const T = (s) => (en ? EN[s] || EN_EXTRA[s] || s : s);
    return {
      head: T("أجهزة الجيم اللي عندك"),
      sub: T("البرامج بتتبني على اللي عندك. اختار اللي متاح في جيمك."),
      body: T("وزن الجسم"),
      chips: EQUIPMENT_CHOICES.map((n) => T(n)),
      idle: T("لسه مختارتش أجهزة. البرامج بتظهر بكل الأجهزة."),
      pickedTpl: T("البرامج هتتبني على {0} + وزن الجسم."),
      bodyOnly: T("هتتبني على وزن الجسم بس."),
      reset: T("رجّع كل الأجهزة"),
    };
  }, [lang]);
  const summary = !started
    ? labels.idle
    : picked.length
      ? labels.pickedTpl.split("{0}").join(picked.join(" + "))
      : labels.bodyOnly;
  return (
    <div className="glass equip-strip">
      <div className="equip-head">
        <b>{labels.head}</b>
        <span>{labels.sub}</span>
      </div>
      <div className="equip-chips">
        <i className="equip-chip is-always">{labels.body}</i>
        {EQUIPMENT_CHOICES.map((name, i) => (
          <button
            key={name}
            type="button"
            className={"equip-chip" + (picked.includes(name) ? " on" : "")}
            aria-pressed={picked.includes(name)}
            onClick={() => onChange(name)}
          >
            {labels.chips[i]}
          </button>
        ))}
      </div>
      <p className="equip-note">
        <span>{summary}</span>
        {started && <button type="button" className="equip-reset" onClick={() => onChange(null)}>{labels.reset}</button>}
      </p>
    </div>
  );
}

export default function Programs() {
  const [version] = useStoreVersion();
  const toast = useToast();
  const confirm = useConfirm();
  const { t } = useI18n();
  const [detailId, setDetailId] = useState(null);
  const [goal, setGoal] = useState("all");
  const [ownerGender,setOwnerGender]=useState("all");
  const [building,setBuilding]=useState(null); // null | {} for new | {id,...} for edit
  const [equipment,setEquipmentState]=useState(() => Store.getEquipment());

  const programs = useMemo(() => Store.getPrograms().filter(p=>!Store.isOwnerView()||ownerSectionMatches(ownerGender,p.only==="female")), [version,ownerGender]);
  const active = useMemo(() => programDisplay(Store.getActiveProgram()), [version]);
  const recommendedId = useMemo(() => Store.getRecommendedProgramId(), [version]);
  const shownRaw = goal === "all" ? programs : programs.filter((p) => p.goal === goal);
  const shown = recommendedId ? [...shownRaw].sort((a, b) => (b.id === recommendedId) - (a.id === recommendedId)) : shownRaw;
  const detailProgram = detailId ? programs.find((p) => p.id === detailId) : null;

  useEffect(() => {
    const id = programIdFromSearch(window.location.search, Store.getPrograms().map((p) => p.id));
    if (id) setDetailId(id);
  }, []);
  async function handleShare(p) {
    const r = await shareText({ title: p.name, text: txf(`برنامج {0} على GYMAK`, [p.name]), url: programLink(p.id) });
    if (r === "copied") toast(tx("اتنسخ لينك البرنامج."));
    else if (r === "failed") toast(tx("معرفناش نشارك اللينك."));
  }
  function changeEquipment(name) {
    const cur = Store.getEquipment();
    const next = name === null ? null : cur && cur.includes(name) ? cur.filter((x) => x !== name) : [...(cur || []), name];
    try { Store.setEquipment(next); } catch { toast(tx("معرفناش نحفظ الأجهزة. جرّب تاني.")); return; }
    setEquipmentState(Store.getEquipment());
    buzz(10);
    toast(tx("اتحفظت أجهزتك. البرامج هتتبني عليها."));
  }
  async function handleApply(id) {
    const prev = Store.getActiveProgram();
    if (prev && prev.id === id) { toast(tx("البرنامج ده مطبّق بالفعل.")); return; }
    const target = programs.find((p) => p.id === id);
    if (prev) {
      const ok = await confirm({ title: tx("تغيّر البرنامج؟"), label: txf(`هتبدّل "{0}" بـ "{1}". سجلاتك وتمارينك ما بتتمسحش.`, [programDisplay(prev).name, target ? programDisplay(target).name : ""]), confirmLabel: tx("غيّر") });
      if (!ok) return;
    }
    Store.applyProgram(id);
    buzz(15);
    toast(txf(`اتطبّق: {0}`, [target ? target.name : ""]), {
      duration: 6000,
      action: { label: tx("تراجع"), onClick: () => { if (prev) Store.applyProgram(prev.id); else Store.stopProgram(); } },
    });
  }
  async function handleDeleteCustom(p) {
    const ok = await confirm({ title: tx("تمسح البرنامج ده؟"), label: txf(`"{0}" هيختفي من قايمة برامجك. سجلاتك ما بتتمسحش.`, [p.name]), confirmLabel: tx("مسح"), danger: true });
    if (!ok) return;
    Store.deleteCustomProgram(p.id);
    toast(tx("البرنامج اتمسح."));
  }

  async function handleStop() {
    if (!active) return;
    const ok = await confirm({ title: tx("توقّف البرنامج الحالي؟"), label: tx("سجلاتك وتمارينك هتفضل زي ما هي."), confirmLabel: tx("إيقاف"), danger: true });
    if (!ok) return;
    const prev = Store.stopProgram();
    toast(tx("البرنامج اتوقّف."), { duration: 6000, action: { label: tx("تراجع"), onClick: () => { if (prev) Store.applyProgram(prev); } } });
  }

  return (
    <>
      <SectionNav group="train" title={tx("تدريب")} />
      {Store.isOwnerView()?<OwnerGenderSwitch value={ownerGender} onChange={setOwnerGender}/>:<p className="pc-hint">{Store.getProfile().gender==='female'?tx("قسم تمارين البنات"):tx("قسم تمارين الرجال")}</p>}

      <p className="pg-sub">{tx("اختار برنامج وطبّقه تلقائيًا على جدولك")}</p>

      <EquipmentStrip value={equipment} onChange={changeEquipment} />

      {active && (
        <div className="glass active-banner">
          <div className="active-ic">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="active-name">{tx("البرنامج الحالي:")} {active.name}</div>
            <div className="active-sub">{active.daysPerWeek}</div>
          </div>
          <div className="active-actions">
            <Link to="/exercises" className="btn btn-primary active-go">{tx("ابدأ")}</Link>
            <button type="button" className="active-stop" onClick={handleStop}>{tx("إيقاف")}</button>
          </div>
        </div>
      )}

      <div className="goal-tabs" role="tablist" aria-label={tx("الهدف")}>
        {GOALS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={goal === id} className={"goal-tab" + (goal === id ? " on" : "")} onClick={() => setGoal(id)}>{label}</button>
        ))}
      </div>

      <button type="button" className="btn pg-build" onClick={() => setBuilding({})}>{tx("+ اعمل برنامجك")}</button>

      {shown.length === 0 && <div className="glass" style={{ padding: 20, textAlign: "center", color: "var(--text-dim)", fontWeight: 700, fontSize: 13 }}>{tx("مفيش برامج بالهدف ده دلوقتي.")}</div>}
      {shown.map((pRaw) => {
        const p = programDisplay(pRaw);
        const isActive = active && active.id === p.id;
        const isRecommended = recommendedId === p.id && !isActive;
        const days = (String(p.daysPerWeek).match(/[0-9٠-٩]+/) || ["•"])[0];
        return (
          <div className={"pg-card" + (isActive ? " is-on" : "") + (isRecommended ? " feature" : "")} key={p.id}>
            <button type="button" className="pg-main" onClick={() => setDetailId(p.id)} aria-label={txf(`تفاصيل {0}`, [p.name])}>
              <div className="pg-days"><b>{days}</b><span>{tx("أيام")}</span></div>
              <div className="pg-body">
                {isRecommended && <span className="pg-badge">{tx("★ موصى به ليك")}</span>}
                <span className="pg-name">{p.name}</span>
                <span className="pg-meta">{p.goal ? GOAL_LABEL[p.goal] : ""} · {p.level}</span>
                {isRecommended && <span className="pg-desc">{p.desc}</span>}
                <span className="pg-chips">{p.dayChips.slice(0, 4).map((c, i) => <i key={i}>{dayTitleEn(c)}</i>)}</span>
              </div>
            </button>
            <button type="button" className={"pg-apply" + (isActive ? " on" : "")} aria-disabled={isActive || undefined} onClick={() => handleApply(p.id)}>
              {isActive ? tx("✓ مطبّق") : tx("طبّق")}
            </button>
            {p.custom && (
              <div className="pg-own">
                <button type="button" onClick={() => setBuilding(Store.getCustomPrograms().find((c) => c.id === p.id) || {})}>{tx("تعديل")}</button>
                <button type="button" className="danger" onClick={() => handleDeleteCustom(p)}>{tx("مسح")}</button>
              </div>
            )}
          </div>
        );
      })}

      {building && (
        <ProgramBuilder
          initial={building.id ? building : null}
          onClose={() => setBuilding(null)}
          onSaved={(p) => toast(txf(`اتحفظ: {0}`, [p.name]))}
        />
      )}

      {detailProgram && (
        <ProgramDetailSheet
          program={detailProgram}
          isActive={active?.id === detailProgram.id}
          onClose={() => setDetailId(null)}
          onApply={async () => { await handleApply(detailProgram.id); setDetailId(null); }}
          onShare={() => handleShare(detailProgram)}
          t={t}
        />
      )}
    </>
  );
}
