import OwnerGenderSwitch, { ownerSectionMatches } from "../../components/OwnerGenderSwitch";
import RamadanCard from "../../components/RamadanCard";
import { dayTitleEn } from "../../lib/i18n/programsEn";
import SectionNav from "../../components/layout/SectionNav";
import GxIcon from "../../components/brand/GxIcon";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Store from "../../lib/store/gymakStore";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import ExerciseCard from "./ExerciseCard";
import AddExerciseSheet from "./AddExerciseSheet";
import DayPlan from "./DayPlan";
import EmptyState from "../../components/ui/EmptyState";
import { haystack, matchesQuery, DIFFICULTIES, EQUIPMENT_ORDER, isHomeExercise } from "../../lib/exerciseMeta";
import WomenNotes from "../../components/WomenNotes";
import { isEn } from "../../lib/i18n/lang";
import { equipmentEn, difficultyEn, muscleEn } from "../../lib/i18n/maps";
import { getFavs, toggleFav } from "../../lib/exerciseFavs";
import { saveExerciseMedia, deleteExerciseMedia } from "../../lib/exerciseMedia";
import { tx, txf } from "../../lib/i18n/tx";
import { isGluteExercise, REGION_NOTE } from "../../lib/content/womenRegions43";
import { SORTS, muscleFilters } from "./exerciseFilters";
import Icon from "../../components/ui/Icons";
import "./exercises25.css";


function lastDate(id) {
  const l = Store.getLastExerciseLog(id);
  return l && l.date ? String(l.date) : "";
}

export default function Exercises() {
  const navigate = useNavigate();
  const [version, refresh] = useStoreVersion(); // bumped locally after mutations, and remotely after a sync pull
  const [activeMuscle, setActiveMuscle] = useState("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [scope, setScope] = useState(null); // null uses the account default until the user chooses
  const [equip, setEquip] = useState("");
  const [diff, setDiff] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [homeOnly, setHomeOnly] = useState(false);
  const [gymOnly, setGymOnly] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const [ownerGender,setOwnerGender]=useState("all");
  const isFemale = useMemo(() => Store.getProfile().gender === "female", [version]);
  const showWomenChip = useMemo(() => Store.canSeeWomenContent(), [version]);
  const [mediaError, setMediaError] = useState("");
  const [sort, setSort] = useState("default");
  const [showFilters, setShowFilters] = useState(false);
  const [openMap, setOpenMap] = useState({});
  const [favs, setFavs] = useState(() => getFavs());
  const todayIds = useMemo(() => new Set(Store.getTodayPlanIds()), [version]);

  const all = useMemo(() => Store.getExercises().filter(e=>!Store.isOwnerView()||e.custom||(ownerGender==="all"||ownerSectionMatches(ownerGender,ownerGender==="female"?Store.isWomenExercise(e):e.only==="female"))), [version,ownerGender]);
  const activeProgram = useMemo(() => Store.getActiveProgram(), [version]);
  const rotation = useMemo(() => (activeProgram ? Store.getProgramRotation() : null), [activeProgram, version]);
  // Default: the split day view when a program is active, the whole library for the owner or with no program.
  const rawScope = scope ?? (Store.isOwnerView() ? "all" : rotation ? "day" : "program");
  const effectiveScope = rawScope === "day" && !rotation ? "program" : rawScope;
  // Searching leaves the day view so results come from the whole program, not just one day.
  const dayMode = effectiveScope === "day" && !search.trim();
  const programExerciseIds = useMemo(
    () => (activeProgram ? Store.getProgramExerciseIds(activeProgram.id) : null),
    [activeProgram, version]
  );
  // Hidden exercises: kept out of the library list, but still shown (marked
  // «مخفي») inside a program that calls for them, and restorable from «المخفي».
  const hiddenSet = useMemo(() => new Set(Store.getHiddenExerciseIds()), [version]);
  const hiddenProgramExtras = useMemo(() => {
    if (!programExerciseIds || !hiddenSet.size) return [];
    return Store.getHiddenExercises().filter((ex) => programExerciseIds.has(ex.id));
  }, [programExerciseIds, hiddenSet]);

  // With a program active, show only its exercises plus the user's own,
  // unless they ask for the whole library.
  const scopedList = useMemo(() => {
    if (effectiveScope === "all" || !activeProgram || !programExerciseIds) return all;
    const own = all.filter((ex) => ex.custom || programExerciseIds.has(ex.id));
    // A program's own exercise keeps working while hidden: show it here instead
    // of leaving the program with a gap the user never asked for.
    const missing = hiddenProgramExtras.filter((ex) => !own.some((o) => o.id === ex.id));
    return missing.length ? [...own, ...missing] : own;
  }, [all, effectiveScope, activeProgram, programExerciseIds, hiddenProgramExtras]);

  const hays = useMemo(() => {
    const m = new Map();
    scopedList.forEach((ex) => m.set(ex.id, haystack(ex, Store.getMuscleMeta(ex.muscle).label)));
    return m;
  }, [scopedList]);

  const equipOptions = useMemo(() => {
    const present = new Set(scopedList.map((e) => e.equipment).filter(Boolean));
    const ordered = EQUIPMENT_ORDER.filter((x) => present.has(x));
    return ordered.concat([...present].filter((x) => !EQUIPMENT_ORDER.includes(x)));
  }, [scopedList]);

  const filtered = useMemo(() => {
    const list = scopedList.filter((ex) => {
      if (activeMuscle === "glutes") { if (!isGluteExercise(ex)) return false; }
      else if (activeMuscle !== "all" && ex.muscle !== activeMuscle) return false;
      if (equip && ex.equipment !== equip) return false;
      if (diff && ex.difficulty !== diff) return false;
      if (favOnly && !favs.has(ex.id)) return false;
      if (mineOnly && !ex.custom) return false;
      if (homeOnly && !isHomeExercise(ex)) return false;
      if (gymOnly && !(ex.venue === "gym" || (!ex.venue && !isHomeExercise(ex)))) return false;
      if (womenOnly && ex.only !== "female") return false;
      if (search.trim() && !matchesQuery(hays.get(ex.id) || "", search)) return false;
      return true;
    });
    if (sort === "alpha") return list.slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
    if (sort === "recent") {
      return list.slice().sort((a, b) => {
        const da = lastDate(a.id), db = lastDate(b.id);
        if (da === db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return da < db ? 1 : -1;
      });
    }
    // Women see the women-specific moves first in the default order.
    if (isFemale) return [...list.filter((e) => e.only === "female"), ...list.filter((e) => e.only !== "female")];
    return list;
  }, [scopedList, activeMuscle, equip, diff, favOnly, mineOnly, homeOnly, gymOnly, womenOnly, isFemale, favs, search, hays, sort]);

  const groups = {};
  filtered.forEach((ex) => {
    if (!groups[ex.muscle]) groups[ex.muscle] = [];
    groups[ex.muscle].push(ex);
  });
  const groupKeys = Object.keys(groups);

  const muscleCount = new Set(scopedList.map((ex) => ex.muscle)).size;
  const mineCount = all.filter((e) => e.custom).length;
  const activeFilterCount = (equip ? 1 : 0) + (diff ? 1 : 0) + (favOnly ? 1 : 0) + (mineOnly ? 1 : 0) + (homeOnly ? 1 : 0) + (gymOnly ? 1 : 0) + (womenOnly ? 1 : 0) + (sort !== "default" ? 1 : 0);
  // On the full unfiltered list, start with groups folded so the page isn't a 130-card scroll.
  const autoFold = activeMuscle === "all" && !search.trim() && !equip && !diff && !favOnly && !mineOnly && !homeOnly && !gymOnly && !womenOnly && filtered.length > 40;
  const isOpen = (muscle, idx) => (openMap[muscle] !== undefined ? openMap[muscle] : !autoFold || idx === 0);

  async function handleAddSave(payload) {
    const { mediaFile, ...data } = payload;
    const ex = Store.addExercise(data);
    if (!ex) return;
    setShowAdd(false);
    setSearch("");
    refresh();
    if (mediaFile) {
      try {
        const kind = await saveExerciseMedia(ex.id, mediaFile);
        Store.setExerciseLocalMedia(ex.id, kind);
        refresh();
      } catch {
        await deleteExerciseMedia(ex.id);
        setMediaError(tx("التمرين اتضاف بس الصورة/الفيديو ماتحفظوش (يمكن مساحة الجهاز ممتلئة)."));
      }
    }
  }

  function openAdd(name = "") {
    setAddName(name);
    setShowAdd(true);
  }

  function clearFilters() {
    setEquip(""); setDiff(""); setFavOnly(false); setMineOnly(false); setHomeOnly(false); setGymOnly(false); setWomenOnly(false); setSort("default"); setActiveMuscle("all"); setSearch("");
  }

  return (
    <>
      <SectionNav group="train" />
      {Store.isOwnerView()?<OwnerGenderSwitch value={ownerGender} onChange={setOwnerGender}/>:<p className="pc-hint">{Store.getProfile().gender==='female'?tx("قسم تمارين البنات"):tx("قسم تمارين الرجال")}</p>}

      <RamadanCard kind="train" />
      {!dayMode && <Link to="/workout" className="btn-apply" style={{display:"block",textAlign:"center",padding:14,marginBottom:16}}>{isEn()?"Start / resume workout":"ابدأ أو كمّل تمرينك"} ←</Link>}
      <div className={dayMode ? "page-head" : "ex-hero"}>
        {!dayMode && <img className="ex-hero__img" src="/media/hero-dashboard.jpg" alt="" loading="lazy" decoding="async" />}
        {!dayMode && <span className="ex-hero__veil" />}
        <div className="ex-hero__body">
          <div>
            <h1 className="page-title">{tx("التمارين")}</h1>
            <div className="page-count">{scopedList.length} {tx("تمرين ·")} {muscleCount} {tx("مجموعات عضلية")}</div>
          </div>
          <button type="button" className="add-btn" aria-label={tx("إضافة تمرين جديد")} onClick={() => openAdd()}>
            <Icon name="plus" size={20} stroke={2.4} style={{ color: "var(--on-acc)" }} />
          </button>
        </div>
      </div>

      {activeProgram && !dayMode && (
        <Banner
          badge={tx("البرنامج الحالي")}
          badgeIcon="trophy"
          title={activeProgram.name}
          line={activeProgram.dayChips.slice(0, 3).map((c) => dayTitleEn(c)).join(" · ")}
          cta={tx("تغيير")}
          onCta={() => navigate("/programs")}
          media={<img src="/media/banner-program.jpg" alt="" loading="lazy" decoding="async" />}
          className="ex-progbanner"
        />
      )}

      {activeProgram && (
        <div className="prog-scope-toggle" role="group" aria-label={tx("نطاق التمارين")}>
          {rotation && (
            <button type="button" className={"prog-scope-opt" + (dayMode ? " active" : "")} aria-pressed={dayMode} onClick={() => setScope("day")}>
              {tx("تمرين اليوم")}
            </button>
          )}
          <button type="button" className={"prog-scope-opt" + (effectiveScope === "program" || (effectiveScope === "day" && !dayMode) ? " active" : "")} aria-pressed={effectiveScope === "program" || (effectiveScope === "day" && !dayMode)} onClick={() => setScope("program")}>
            {tx("برنامجي + تماريني الخاصة")}
          </button>
          <button type="button" className={"prog-scope-opt" + (effectiveScope === "all" ? " active" : "")} aria-pressed={effectiveScope === "all"} onClick={() => setScope("all")}>
            {tx("كل المكتبة")}
          </button>
        </div>
      )}

      <div className="ex-sticky">
        <div className="glass search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
          <input type="search" aria-label={tx("بحث في التمارين")} placeholder={tx("دور بالاسم أو العضلة أو المعدة (dumbbell...)")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {!dayMode && <div className="filters" role="group" aria-label={tx("العضلة")}>
          {muscleFilters(isFemale).map((f) => (
            <button
              type="button"
              key={f.m}
              className={"chip chip-btn" + (activeMuscle === f.m ? " active" : "")}
              aria-pressed={activeMuscle === f.m}
              onClick={() => setActiveMuscle(f.m)}
            >
              {f.color && <span className="dot" style={{ background: f.color, color: f.color }} />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>}
        {!dayMode && isFemale && <WomenNotes />}
        {!dayMode && isFemale && activeMuscle !== "all" && activeMuscle !== "cardio" && (
          <p className="region-note" style={{ margin: "8px 4px 0", fontSize: 12.5, color: "var(--text-dim)", lineHeight: 1.6 }}>{isEn() ? REGION_NOTE.en : REGION_NOTE.ar}</p>
        )}
      </div>

      {dayMode && rotation && (
        <DayPlan
          program={activeProgram}
          rotation={rotation}
          favs={favs}
          onToggleFav={(id) => setFavs(toggleFav(id))}
          todayIds={todayIds}
          onToggleToday={(id) => { Store.toggleTodayPlan(id); refresh(); }}
          refresh={refresh}
        />
      )}

      {!dayMode && !search.trim() && (
        <div className="ex-muscles" role="group" aria-label={tx("تمارين حسب العضلة")}>
          {muscleFilters(isFemale)
            .filter((f) => ["chest", "back", "shoulders", "arms", "legs", "core"].includes(f.m))
            .map((f) => (
              <button
                key={f.m}
                type="button"
                className={"ex-muscle" + (activeMuscle === f.m ? " on" : "")}
                aria-pressed={activeMuscle === f.m}
                onClick={() => setActiveMuscle(activeMuscle === f.m ? "all" : f.m)}
              >
                <img src={`/media/muscle-${f.m}.jpg`} alt="" loading="lazy" decoding="async" />
                <span>{f.label}</span>
              </button>
            ))}
        </div>
      )}

      {!dayMode && <div className="ex-toolbar">
        <button type="button" className={"chip chip-btn" + (showFilters ? " active" : "")} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <span>{tx("فلاتر وترتيب")}</span>
          {activeFilterCount > 0 && <span className="count-dot">{activeFilterCount}</span>}
        </button>
        <Link to="/exercises/picker" className="chip chip-btn" style={{ textDecoration: "none" }}>
          <span>{tx("اختار تمارينك")}</span>
        </Link>
        {hiddenSet.size > 0 && (
          <Link to="/exercises/hidden" className="chip chip-btn" style={{ textDecoration: "none" }}>
            <span>{tx("المخفي")} ({hiddenSet.size})</span>
          </Link>
        )}
        <button type="button" className={"chip chip-btn" + (favOnly ? " active" : "")} aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>
          <GxIcon name="star" size={15} /> <span>{tx("المفضلة")}</span>
        </button>
        <button type="button" className={"chip chip-btn" + (mineOnly ? " active" : "")} aria-pressed={mineOnly} onClick={() => setMineOnly((v) => !v)}>
          <GxIcon name="dumbbell" size={15} /> <span>{tx("تماريني (")}{mineCount})</span>
        </button>
        <button type="button" className={"chip chip-btn" + (homeOnly ? " active" : "")} aria-pressed={homeOnly} onClick={() => { setHomeOnly((v) => !v); setGymOnly(false); }}>
          <GxIcon name="home" size={15} /> <span>{tx("في البيت")}</span>
        </button>
        <button type="button" className={"chip chip-btn" + (gymOnly ? " active" : "")} aria-pressed={gymOnly} onClick={() => { setGymOnly((v) => !v); setHomeOnly(false); }}>
          <span>{isEn() ? "Gym" : "الجيم"}</span>
        </button>
        {showWomenChip && (
          <button type="button" className={"chip chip-btn" + (womenOnly ? " active" : "")} aria-pressed={womenOnly} onClick={() => setWomenOnly((v) => !v)}>
            <span>{tx("للبنات")}</span>
          </button>
        )}
        <span className="page-count" style={{ marginInlineStart: "auto" }}>{filtered.length} {tx("نتيجة")}</span>
      </div>}

      {!dayMode && showFilters && (
        <div className="glass ex-filter-panel">
          <div className="ex-filter-row">
            <span className="ex-filter-label">{tx("المعدة")}</span>
            <button type="button" className={"chip chip-btn sm" + (!equip ? " active" : "")} onClick={() => setEquip("")}>{tx("الكل")}</button>
            {equipOptions.map((x) => (
              <button type="button" key={x} className={"chip chip-btn sm" + (equip === x ? " active" : "")} aria-pressed={equip === x} onClick={() => setEquip(equip === x ? "" : x)}>{isEn() ? equipmentEn(x) : x}</button>
            ))}
          </div>
          <div className="ex-filter-row">
            <span className="ex-filter-label">{tx("الصعوبة")}</span>
            <button type="button" className={"chip chip-btn sm" + (!diff ? " active" : "")} onClick={() => setDiff("")}>{tx("الكل")}</button>
            {DIFFICULTIES.map((x) => (
              <button type="button" key={x} className={"chip chip-btn sm" + (diff === x ? " active" : "")} aria-pressed={diff === x} onClick={() => setDiff(diff === x ? "" : x)}>{isEn() ? difficultyEn(x) : x}</button>
            ))}
          </div>
          <div className="ex-filter-row">
            <span className="ex-filter-label">{tx("الترتيب")}</span>
            {SORTS.map((x) => (
              <button type="button" key={x.k} className={"chip chip-btn sm" + (sort === x.k ? " active" : "")} aria-pressed={sort === x.k} onClick={() => setSort(x.k)}>{x.label}</button>
            ))}
          </div>
          <div className="diff-legend">
            <span>{tx("مبتدئ: حركة بسيطة وآمنة للبداية")}</span>
            <span>{tx("متوسط: محتاج تكنيك وأوزان معقولة")}</span>
            <span>{tx("متقدم: حركة مركبة محتاجة خبرة")}</span>
          </div>
        </div>
      )}

      {mediaError && <div className="ex-field-err" role="alert" style={{ margin: "0 0 10px" }}>{mediaError}</div>}

      {dayMode ? null : !filtered.length ? (
        <EmptyState
          type="search"
          title={mineOnly && !search.trim() ? tx("لسه ما ضفتش تمارين خاصة بيك") : favOnly && !search.trim() ? tx("مفيش تمارين في المفضلة لسه") : tx("مفيش تمارين مطابقة")}
          subtitle={mineOnly && !search.trim() ? tx("دوس على + وضيف تمرينك بصورة أو فيديو من الكاميرا.") : favOnly && !search.trim() ? tx("دوس على النجمة في أي تمرين عشان يتحفظ هنا.") : tx("جرّب كلمة تانية أو شيل الفلاتر، أو ضيفه كتمرين خاص بيك.")}
          ctaLabel={search.trim() ? txf(`+ أضف "{0}"`, [search.trim()]) : tx("+ إضافة تمرين")}
          onCta={() => openAdd(search.trim())}
        />
      ) : (
        <>
          {activeFilterCount > 0 && (
            <button type="button" className="chip chip-btn sm" style={{ marginBottom: 8 }} onClick={clearFilters}>{tx("مسح الفلاتر")}</button>
          )}
          {groupKeys.map((muscle, idx) => {
            const meta = Store.getMuscleMeta(muscle);
            const items = groups[muscle];
            const open = isOpen(muscle, idx);
            return (
              <section key={muscle} aria-label={isEn() ? muscleEn(meta.label) : meta.label}>
                <div className={"group-head" + (open ? "" : " closed")}>
                  <button type="button" className="group-head-btn" aria-expanded={open} onClick={() => setOpenMap((m) => ({ ...m, [muscle]: !open }))}>
                    <span className="dot" style={{ background: meta.color, color: meta.color }} />
                    {isEn() ? muscleEn(meta.label) : meta.label}
                    <span className="group-count">{items.length} {tx("تمرين")}</span>
                    <svg className="chev-g" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </div>
                {open && <div className="exg">{items.map((ex) => (
                  <ExerciseCard
                    key={ex.id}
                    ex={ex}
                    meta={meta}
                    fav={favs.has(ex.id)}
                    onToggleFav={(id) => setFavs(toggleFav(id))}
                    inToday={todayIds.has(ex.id)}
                    onToggleToday={(id) => { Store.toggleTodayPlan(id); refresh(); }}
                    hidden={hiddenSet.has(ex.id)}
                    onDeleted={refresh}
                  />
                ))}</div>}
              </section>
            );
          })}
          <div className="ex-help">{tx("اضغط مطوّل على أي تمرين لحذفه، أو افتحه واحذفه من جوا. عايز تشيله من غير حذف؟ اضغط «اختار تمارينك».")}</div>
        </>
      )}

      {showAdd && <AddExerciseSheet initialName={addName} existingNames={all.map((e) => e.name)} onClose={() => setShowAdd(false)} onSave={handleAddSave} />}
    </>
  );
}
