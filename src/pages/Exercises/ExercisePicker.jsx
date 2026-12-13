// «اختار تمارينك» — the user picks which exercises appear in their library.
// One merged catalogue stays in code; this screen only hides the ones they do
// not want to see. Hidden is not deleted: everything here is restorable from
// «المخفي», and a program keeps working even when one of its exercises is hidden.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SectionNav from "../../components/layout/SectionNav";
import Store from "../../lib/store/gymakStore";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import ExerciseCard from "./ExerciseCard";
import EmptyState from "../../components/ui/EmptyState";
import { haystack, matchesQuery, DIFFICULTIES, EQUIPMENT_ORDER, isHomeExercise } from "../../lib/exerciseMeta";
import { isEn } from "../../lib/i18n/lang";
import { equipmentEn, difficultyEn, muscleEn } from "../../lib/i18n/maps";
import { getFavs, toggleFav } from "../../lib/exerciseFavs";
import { tx } from "../../lib/i18n/tx";
import { SORTS, muscleFilters } from "./exerciseFilters";

export default function ExercisePicker() {
  const [version, refresh] = useStoreVersion();
  const toast = useToast();
  const [activeMuscle, setActiveMuscle] = useState("all");
  const [search, setSearch] = useState("");
  const [equip, setEquip] = useState("");
  const [diff, setDiff] = useState("");
  const [homeOnly, setHomeOnly] = useState(false);
  const [sort, setSort] = useState("default");
  const [openMap, setOpenMap] = useState({});
  const [favs, setFavs] = useState(() => getFavs());
  const isFemale = useMemo(() => Store.getProfile().gender === "female", [version]);

  // The picker shows the whole library, hidden ones included, so a mistaken
  // hide is always one tap from coming back.
  const all = useMemo(() => Store.getExercises({ includeHidden: true }), [version]);
  const hiddenSet = useMemo(() => new Set(Store.getHiddenExerciseIds()), [version]);

  const hays = useMemo(() => {
    const m = new Map();
    all.forEach((ex) => m.set(ex.id, haystack(ex, Store.getMuscleMeta(ex.muscle).label)));
    return m;
  }, [all]);

  const equipOptions = useMemo(() => {
    const present = new Set(all.map((e) => e.equipment).filter(Boolean));
    return EQUIPMENT_ORDER.filter((x) => present.has(x)).concat([...present].filter((x) => !EQUIPMENT_ORDER.includes(x)));
  }, [all]);

  const filtered = useMemo(() => {
    const list = all.filter((ex) => {
      if (activeMuscle !== "all" && ex.muscle !== activeMuscle) return false;
      if (equip && ex.equipment !== equip) return false;
      if (diff && ex.difficulty !== diff) return false;
      if (homeOnly && !isHomeExercise(ex)) return false;
      if (search.trim() && !matchesQuery(hays.get(ex.id) || "", search)) return false;
      return true;
    });
    if (sort === "alpha") return list.slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
    return list;
  }, [all, activeMuscle, equip, diff, homeOnly, search, hays, sort]);

  const groups = {};
  filtered.forEach((ex) => {
    if (!groups[ex.muscle]) groups[ex.muscle] = [];
    groups[ex.muscle].push(ex);
  });
  const groupKeys = Object.keys(groups);
  const shown = all.length - hiddenSet.size;

  function toggleHidden(id, hide) {
    try {
      Store.setExerciseHidden(id, hide);
      toast(hide ? tx("التمرين اتشال من مكتبتك. تقدر ترجعه من «المخفي».") : tx("التمرين رجع لمكتبتك."));
    } catch {
      toast(tx("مقدرناش نحفظ التغيير. جرّب تاني."));
    }
    refresh();
  }

  const isOpen = (muscle) => (openMap[muscle] !== undefined ? openMap[muscle] : true);

  return (
    <>
      <SectionNav group="train" />
      <div className="page-head">
        <div>
          <h1 className="page-title">{tx("اختار تمارينك")}</h1>
          <div className="page-count">{shown} {tx("من")} {all.length} {tx("تمرين ظاهرين في مكتبتك")}</div>
        </div>
      </div>
      <p className="pc-hint">
        {tx("شيل أي تمرين مش عايزه يظهرلك. مش بيتحذف ولا بيتشال من برنامجك، وتقدر ترجعه في أي وقت من «المخفي».")}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 12px" }}>
        <Link to="/exercises" className="chip chip-btn" style={{ textDecoration: "none" }}>{tx("رجوع للمكتبة")}</Link>
        <Link to="/exercises/hidden" className="chip chip-btn" style={{ textDecoration: "none" }}>
          {tx("المخفي")} ({hiddenSet.size})
        </Link>
      </div>

      <div className="ex-sticky">
        <div className="glass search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
          <input type="search" aria-label={tx("بحث في التمارين")} placeholder={tx("دور بالاسم أو العضلة أو المعدة (dumbbell...)")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filters" role="group" aria-label={tx("العضلة")}>
          {muscleFilters(isFemale).map((f) => (
            <button type="button" key={f.m} className={"chip chip-btn" + (activeMuscle === f.m ? " active" : "")} aria-pressed={activeMuscle === f.m} onClick={() => setActiveMuscle(f.m)}>
              {f.color && <span className="dot" style={{ background: f.color, color: f.color }} />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="glass ex-filter-panel" style={{ marginBottom: 10 }}>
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
          <span className="ex-filter-label">{tx("المكان")}</span>
          <button type="button" className={"chip chip-btn sm" + (homeOnly ? " active" : "")} aria-pressed={homeOnly} onClick={() => setHomeOnly((v) => !v)}>{tx("في البيت")}</button>
          <span className="ex-filter-label">{tx("الترتيب")}</span>
          {SORTS.filter((s) => s.k !== "recent").map((x) => (
            <button type="button" key={x.k} className={"chip chip-btn sm" + (sort === x.k ? " active" : "")} aria-pressed={sort === x.k} onClick={() => setSort(x.k)}>{x.label}</button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState
          type="search"
          title={tx("مفيش تمارين مطابقة")}
          subtitle={tx("جرّب كلمة تانية أو شيل الفلاتر.")}
          ctaLabel={tx("مسح الفلاتر")}
          onCta={() => { setEquip(""); setDiff(""); setHomeOnly(false); setActiveMuscle("all"); setSearch(""); setSort("default"); }}
        />
      ) : (
        <>
          {groupKeys.map((muscle) => {
            const meta = Store.getMuscleMeta(muscle);
            const items = groups[muscle];
            const open = isOpen(muscle);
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
                    hidden={hiddenSet.has(ex.id)}
                    onToggleHidden={toggleHidden}
                    onDeleted={refresh}
                  />
                ))}</div>}
              </section>
            );
          })}
          <div className="ex-help">{tx("لو غلطت، اضغط علامة العين تاني عشان التمرين يرجع.")}</div>
        </>
      )}
    </>
  );
}
