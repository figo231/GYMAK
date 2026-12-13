// «المخفي» — everything the user hid from their library, with a restore action.
// Hiding never deletes: the exercise stayed in state and in any program that
// uses it, so restoring puts it straight back in the list.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SectionNav from "../../components/layout/SectionNav";
import Store from "../../lib/store/gymakStore";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { useToast } from "../../hooks/useToast";
import { useConfirm } from "../../hooks/useDialog";
import ExerciseCard from "./ExerciseCard";
import EmptyState from "../../components/ui/EmptyState";
import { isEn } from "../../lib/i18n/lang";
import { muscleEn } from "../../lib/i18n/maps";
import { getFavs, toggleFav } from "../../lib/exerciseFavs";
import { tx, txf } from "../../lib/i18n/tx";

export default function HiddenExercises() {
  const [version, refresh] = useStoreVersion();
  const toast = useToast();
  const confirm = useConfirm();
  const [favs, setFavs] = useState(() => getFavs());

  const hidden = useMemo(() => Store.getHiddenExercises(), [version]);

  const groups = {};
  hidden.forEach((ex) => {
    if (!groups[ex.muscle]) groups[ex.muscle] = [];
    groups[ex.muscle].push(ex);
  });

  function restore(id, hide) {
    try {
      Store.setExerciseHidden(id, hide);
      toast(hide ? tx("التمرين اتشال من مكتبتك تاني.") : tx("التمرين رجع لمكتبتك."));
    } catch {
      toast(tx("مقدرناش نحفظ التغيير. جرّب تاني."));
    }
    refresh();
  }

  async function restoreAll() {
    const ok = await confirm({
      title: tx("ترجّع كل التمارين المخفية؟"),
      label: txf(`هيرجع {0} تمرين لمكتبتك.`, [hidden.length]),
      confirmLabel: tx("رجّع الكل"),
    });
    if (!ok) return;
    try {
      Store.restoreAllHiddenExercises();
      toast(tx("كل التمارين رجعت لمكتبتك."));
    } catch {
      toast(tx("مقدرناش نحفظ التغيير. جرّب تاني."));
    }
    refresh();
  }

  return (
    <>
      <SectionNav group="train" />
      <div className="page-head">
        <div>
          <h1 className="page-title">{tx("المخفي")}</h1>
          <div className="page-count">{hidden.length} {tx("تمرين مخفي")}</div>
        </div>
      </div>
      <p className="pc-hint">
        {tx("التمارين دي مش ظاهرة في مكتبتك، لكنها موجودة زي ما هي وسجلاتك وبرامجك ما اتغيروش. اضغط علامة العين عشان ترجع.")}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 12px" }}>
        <Link to="/exercises" className="chip chip-btn" style={{ textDecoration: "none" }}>{tx("رجوع للمكتبة")}</Link>
        <Link to="/exercises/picker" className="chip chip-btn" style={{ textDecoration: "none" }}>{tx("اختار تمارينك")}</Link>
        {hidden.length > 0 && (
          <button type="button" className="chip chip-btn" onClick={restoreAll}>{tx("رجّع الكل")}</button>
        )}
      </div>

      {!hidden.length ? (
        <EmptyState
          type="dumbbell"
          title={tx("مفيش تمارين مخفية")}
          subtitle={tx("لو شلت تمرين من مكتبتك هيظهر هنا، وتقدر ترجعه بأي وقت.")}
        />
      ) : (
        Object.keys(groups).map((muscle) => {
          const meta = Store.getMuscleMeta(muscle);
          const items = groups[muscle];
          return (
            <section key={muscle} aria-label={isEn() ? muscleEn(meta.label) : meta.label}>
              <div className="group-head">
                <div className="group-head-btn" style={{ cursor: "default" }}>
                  <span className="dot" style={{ background: meta.color, color: meta.color }} />
                  {isEn() ? muscleEn(meta.label) : meta.label}
                  <span className="group-count">{items.length} {tx("تمرين")}</span>
                </div>
              </div>
              <div className="exg">{items.map((ex) => (
                <ExerciseCard
                  key={ex.id}
                  ex={ex}
                  meta={meta}
                  fav={favs.has(ex.id)}
                  onToggleFav={(id) => setFavs(toggleFav(id))}
                  hidden
                  onToggleHidden={restore}
                />
              ))}</div>
            </section>
          );
        })
      )}
    </>
  );
}
