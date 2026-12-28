// برنامج البداية — the same three questions the first open asks (goal, weight,
// level), reachable later from حسابي ← برنامج البداية to change the answers.
//
// It never replaces a coach's program: if the program a coach sent is the one
// running, the screen offers to keep it and stops there.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SectionNav from "../../components/layout/SectionNav";
import FirstRunSetup from "../../components/FirstRunSetup";
import Store from "../../lib/store/gymakStore";
import { useAuth } from "../../hooks/useAuth";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { latestAssignment } from "../../lib/coach/coachApi";
import { programDisplay } from "../../lib/i18n/programsEn";
import { tx } from "../../lib/i18n/tx";

const card = { padding: 14, borderRadius: 14, border: "1px solid var(--border-soft)", background: "rgba(var(--ink), .04)", marginBottom: 10 };
const row = { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 };

export default function StarterSetup() {
  const { user } = useAuth();
  if (!user?.id) return null;
  return <StarterSetupBody key={user.id} owner={user.id} />;
}

function StarterSetupBody({ owner }) {
  const [, refresh] = useStoreVersion();
  const [coachProgramId, setCoachProgramId] = useState(null);
  const [done, setDone] = useState(false);
  const active = Store.getActiveProgram();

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

  const coachProgram = coachProgramId ? Store.getPrograms().find((p) => p.id === coachProgramId) : null;

  return (
    <>
      <SectionNav group="train" title={tx("تدريب")} />
      <div className="page-head">
        <div>
          <h1 className="page-title">{tx("برنامج البداية")}</h1>
          <div className="page-count">{done ? tx("برنامجك جاهز") : tx("هدفك ووزنك ومستواك")}</div>
        </div>
      </div>

      {coachProgramId ? (
        <section className="glass" style={card} data-testid="starter-coach-kept">
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{tx("عندك برنامج من مدربك شغال")}</div>
          <p style={{ fontSize: 13, lineHeight: 1.7, margin: "0 0 6px" }}>{tx("هنخليه زي ما هو. البرنامج اللي بتبعته مدربك مش بنستبدله تلقائي. لو عايز تغيّره، كلم مدربك أو غيّره بنفسك من البرامج.")}</p>
          {coachProgram && <div style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{programDisplay(coachProgram).name}</div>}
          <div style={row}>
            <Link to="/programs" className="btn btn-primary" style={{ textDecoration: "none" }}>{tx("شوف البرامج ←")}</Link>
            <Link to="/coach" className="btn" style={{ textDecoration: "none" }}>{tx("مدربيني ←")}</Link>
          </div>
        </section>
      ) : (
        <>
          <FirstRunSetup owner={owner} embedded onDone={() => { setDone(true); refresh(); }} />
          <div style={row}>
            <Link to="/programs" className="btn" style={{ textDecoration: "none" }}>{tx("البرامج ←")}</Link>
            <Link to="/exercises/picker" className="btn" style={{ textDecoration: "none" }}>{tx("اختار تمارينك ←")}</Link>
          </div>
        </>
      )}

      <p className="pc-hint">
        <Link to="/science" style={{ textDecoration: "none", color: "var(--accent-text)", fontWeight: 700 }}>{tx("مكتبة العلم: مصادر البرامج ←")}</Link>
      </p>
      {active && <p className="pc-hint">{tx("البرنامج الحالي:")} {programDisplay(active).name}</p>}
    </>
  );
}
