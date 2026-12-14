import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { DetailTopBar } from "../../components/layout/DetailShell";
import BottomNav from "../../components/layout/BottomNav";
import { useToast } from "../../hooks/useToast";
import { useConfirm } from "../../hooks/useDialog";
import { userFacingError } from "../../lib/coach/errors";
import Store from "../../lib/store/gymakStore";
import { sentAssignments, assignProgram, latestAssignment, isCoach, myInvites, respondInvite, inviteTrainee, myTrainees, revokeLink, traineeReport } from "../../lib/coach/coachApi";
import { assignmentPayload, importCoachProgram } from "../../lib/coach/coachProgramImport";
import { importPlan } from "../../lib/coach/programSnapshot";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { activityStrip, attention, filterTrainees, sortTrainees, summarize, weightTrend } from "../../lib/coach/dashboard";
import { tx, txf } from "../../lib/i18n/tx";

const card = { padding: 12, borderRadius: 14, border: "1px solid var(--border-soft)", background: "rgba(var(--ink), .04)", marginBottom: 10 };
const ghost = { background: "none", border: "1px solid var(--border-soft)", borderRadius: 10, padding: "6px 12px", cursor: "pointer", color: "inherit", fontWeight: 700, fontSize: 12 };
const LEVEL = { ok: ["#4ade80", tx("ماشي كويس")], watch: ["#facc15", tx("محتاج متابعة")], risk: ["#f87171", tx("واقف")], unknown: ["#888", "..."] };
const dot = (level) => ({ width: 10, height: 10, borderRadius: 10, display: "inline-block", background: LEVEL[level]?.[0] || "#888", flexShrink: 0 });

function Spark({ trend }) {
  if (!trend) return null;
  const W = 260, H = 44, pts = trend.points.map((p) => `${(p.x * (W - 8) + 4).toFixed(1)},${(p.y * (H - 8) + 4).toFixed(1)}`).join(" ");
  return (
    <div style={{ marginTop: 8 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} aria-label={tx("منحنى الوزن")}><polyline points={pts} fill="none" stroke="var(--accent-text)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <div style={{ fontSize: 12, opacity: 0.75 }}>{tx("التغيير في آخر 30 يوم:")} <b dir="ltr" style={{ unicodeBidi: "isolate" }}>{trend.change > 0 ? "+" : ""}{trend.change}</b> {tx("كجم")}</div>
    </div>
  );
}

function Detail({ trainee, onClose }) {
  const [r, setR] = useState(null);
  const toast = useToast();
  const [prog, setProg] = useState(() => Store.getPrograms()[0]?.id);
  const [sent, setSent] = useState([]);
  const [sending, setSending] = useState(false);
  const pickedCustom = Store.getCustomPrograms().some((p) => p.id === prog);
  useEffect(() => { sentAssignments(trainee.trainee_id).then(setSent).catch(() => setSent([])); }, [trainee.trainee_id]);
  async function send() {
    if (sending) return;
    setSending(true);
    try {
      const payload = assignmentPayload(prog);
      await assignProgram(trainee.trainee_id, payload.programId, "", payload.program);
      toast(payload.program ? tx("اتبعت نسخة من برنامجك للمتدرب ✅") : tx("اتبعت البرنامج للمتدرب ✅"));
      setSent(await sentAssignments(trainee.trainee_id));
    }
    catch (e) { toast(userFacingError(e, tx("فشل الإرسال. اتأكد من الاتصال وحاول تاني."))); }
    finally { setSending(false); }
  }
  useEffect(() => { traineeReport(trainee.trainee_id).then(setR).catch(() => setR({ errors: true })); }, [trainee.trainee_id]);
  const Row = ({ k, v }) => (<div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-soft)", fontSize: 13 }}><span style={{ opacity: 0.7 }}>{k}</span><b>{v}</b></div>);
  return (
    <div className="modal-backdrop open" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="edit-sheet" style={{ maxHeight: "86vh", overflowY: "auto" }}>
        <div className="edit-sheet-handle" />
        <h3>{r?.name || trainee.trainee_email}</h3>
        {!r ? <p className="notif-note">{tx("بيحمّل...")}</p> : r.errors && r.last7 === undefined ? <p className="notif-note">{tx("مقدرناش نجيب البيانات.")}</p> : (
          <>
            <div style={{ display: "flex", gap: 2, margin: "4px 0 8px" }} aria-label={tx("نشاط آخر 30 يوم")}>
              {activityStrip(r.dayList, 30).map((d) => <span key={d.date} title={d.date} style={{ flex: 1, height: 14, borderRadius: 3, background: d.trained ? "var(--accent-text)" : "rgba(128,128,128,.25)" }} />)}
            </div>
            <Row k={tx("آخر تمرين")} v={r.lastWorkout || tx("لسه")} />
            <Row k={tx("أيام التمرين آخر 7 أيام")} v={txf(`{0} من 7`, [r.last7])} />
            <Row k={tx("أيام متتالية")} v={r.streak} />
            <Row k={tx("أيام التمرين آخر 30 يوم")} v={r.days30} />
            <Row k={tx("الوزن")} v={r.weightLast ? txf(`{0} كجم{1}`, [r.weightLast.weight, r.weightFirst && r.weightFirst.date !== r.weightLast.date ? txf(` (من {0})`, [r.weightFirst.weight]) : ""]) : tx("مفيش")} />
            <Row k={tx("متوسط السعرات")} v={r.avgKcal != null ? txf(`{0} سعر`, [r.avgKcal]) : tx("مفيش")} />
            <Row k={tx("متوسط البروتين")} v={r.avgProtein != null ? txf(`{0} جم`, [r.avgProtein]) : tx("مفيش")} />
            <Spark trend={weightTrend(r.weights)} />
            {r.prs.length > 0 && <div style={{ marginTop: 10, fontWeight: 800, fontSize: 13 }}>{tx("آخر الأرقام القياسية")}</div>}
            {r.prs.map((p, i) => (<Row key={i} k={p.exercise_name} v={txf(`{0} كجم`, [p.weight])} />))}
          </>
        )}
        <div style={{ marginTop: 14, fontWeight: 800, fontSize: 13 }}>{tx("ابعتله برنامج تدريب")}</div>
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <select value={prog} onChange={(e) => setProg(e.target.value)} style={{ flex: 1, padding: 9, borderRadius: 10, border: "1px solid var(--border-soft)", fontFamily: "inherit" }}>
            {Store.getPrograms().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="btn btn-primary" style={{ padding: "9px 14px", borderRadius: 10 }} disabled={sending} onClick={send}>{sending ? tx("بيبعت...") : tx("إرسال")}</button>
        </div>
        {pickedCustom && <p className="notif-note" style={{ marginTop: 6 }}>{tx("هيتبعت نسخة من البرنامج زي ما هو دلوقتي. أي تعديل تعمله بعد كده مش هيوصلها لوحده.")}</p>}
        {sent.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12 }}>
            <div style={{ fontWeight: 800, marginBottom: 4 }}>{tx("اللي بعتّه قبل كده")}</div>
            {sent.map((a) => <div key={a.id} style={{ opacity: 0.8 }}>{Store.getPrograms().find((p) => p.id === a.program_id)?.name || a.program?.name || a.program_id} · <span dir="ltr">{String(a.created_at).slice(0, 10)}</span></div>)}
          </div>
        )}
        <div className="edit-sheet-actions" style={{ marginTop: 12 }}><button type="button" onClick={onClose}>{tx("إغلاق")}</button></div>
      </div>
    </div>
  );
}

export default function Coach() {
  const toast = useToast();
  const [coach, setCoach] = useState(null);
  const [invites, setInvites] = useState([]);
  const [trainees, setTrainees] = useState([]);
  const [reports, setReports] = useState({});
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(null);
  const [assign, setAssign] = useState(null);
  const [imported, setImported] = useState(null);
  const [q, setQ] = useState("");
  const [pendingAction, setPendingAction] = useState("");
  const confirmAsync = useConfirm();
  // The coach's program is imported into the store, which is outside React, so
  // the card has to re-render when that write lands.
  useStoreVersion();

  async function load() {
    try {
      const c = await isCoach();
      setCoach(c);
      setInvites(await myInvites());
      const a = await latestAssignment();
      setAssign(a);
      if (a?.program) {
        const res = importCoachProgram(a);
        setImported((prev) => (prev && prev.status === "imported" && res.status === "present" ? prev : res));
      }
      if (c) {
        const t = await myTrainees();
        setTrainees(t);
        t.filter((x) => x.status === "active" && x.trainee_id).forEach((x) => traineeReport(x.trainee_id).then((r) => setReports((p) => ({ ...p, [x.id]: r }))).catch(() => {}));
      }
    } catch (e) { toast(tx("فشل التحميل: ") + tx("اتأكد من الاتصال وحاول تاني.")); }
  }
  useEffect(() => { load(); }, []);

  // What the coach's snapshot could not bring over, measured against this
  // device's library on every visit, so the count does not disappear on reload.
  const gaps = assign?.program ? importPlan(assign.program, new Set(Store.getExercises().map((e) => e.id))) : null;

  const sum = summarize(trainees, reports);
  const list = sortTrainees(filterTrainees(trainees, reports, q), reports);

  async function answer(id, ok) {
    if (pendingAction) return;
    setPendingAction("answer:" + id);
    try { await respondInvite(id, ok); await load(); toast(ok ? tx("اتفعّل المدرب ✅") : tx("اتلغى")); }
    catch (e) { toast(userFacingError(e, tx("فشل. اتأكد من الاتصال وحاول تاني."))); }
    finally { setPendingAction(""); }
  }
  async function invite() {
    if (pendingAction) return;
    setPendingAction("invite");
    try { await inviteTrainee(email); setEmail(""); await load(); toast(tx("اتبعتت الدعوة ✅")); }
    catch (e) { toast(userFacingError(e, tx("مقدرناش نبعت الدعوة. اتأكد من الاتصال وحاول تاني."))); }
    finally { setPendingAction(""); }
  }
  async function revoke(id) {
    if (pendingAction) return;
    const ok = await confirmAsync({ title: tx("هيتوقف وصول المدرب لبيانات المتدرب ده. متأكد؟"), danger: true, confirmLabel: tx("إزالة"), cancelLabel: tx("إلغاء") });
    if (!ok) return;
    setPendingAction("revoke:" + id);
    try { await revokeLink(id); await load(); toast(tx("اتلغت المتابعة")); }
    catch (e) { toast(userFacingError(e, tx("فشل. اتأكد من الاتصال وحاول تاني."))); }
    finally { setPendingAction(""); }
  }

  return (
    <>
      <DetailTopBar backTo="/profile" title={tx("المدربين")} />
      <Link to="/professionals" className="btn btn-secondary" style={{display:"block",textAlign:"center",marginBottom:12,padding:12}}>{tx("المدربين المقترحين وطلبات التواصل ←")}</Link>
      <Link to="/messages" className="btn btn-primary" style={{ display: "block", textAlign: "center", marginBottom: 14 }}>{tx("رسائلي مع المدرب والدكتور ←")}</Link>
      <div style={{ fontWeight: 800, fontSize: 13.5, margin: "4px 0 8px" }}>{tx("مدربيني")}</div>
      {invites.length === 0 && <p className="notif-note">{tx("مفيش مدرب مربوط بحسابك. لو مدربك بعتلك دعوة هتظهر هنا.")}</p>}
      {invites.map((i) => (
        <div key={i.id} style={card}>
          <div dir="ltr" style={{ fontSize: 13, marginBottom: 6 }}>{i.coach_email || tx("مدرب")}</div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>{i.status === "pending" ? tx("لو قبلت، المدرب هيشوف (للقراءة بس): اسمك وطولك، أيام تمرينك، وزنك، أكلك وسعراتك، وأرقامك القياسية. مش هيشوف إيميلك. تقدر توقف في أي وقت. تقبل؟") : tx("بيتابعك دلوقتي: بيشوف اسمك وطولك وتمرينك ووزنك وأكلك وأرقامك القياسية (للقراءة بس).")}</div>
          <div style={{ display: "flex", gap: 8 }}>
            {i.status === "pending" && <button type="button" className="btn btn-primary" style={{ flex: 1, padding: 9, borderRadius: 10 }} disabled={!!pendingAction} onClick={() => answer(i.id, true)}>{tx("قبول")}</button>}
            <button type="button" style={{ ...ghost, flex: 1 }} disabled={!!pendingAction} onClick={() => answer(i.id, false)}>{i.status === "pending" ? tx("رفض") : tx("إيقاف المتابعة")}</button>
          </div>
        </div>
      ))}

      {assign && Store.getPrograms().some((p) => p.id === assign.program_id) && (
        <div style={card}>
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 4 }}>{tx("برنامج من مدربك")}</div>
          <div dir="ltr" style={{ fontSize: 12, opacity: 0.7 }}>{assign.coach_email}</div>
          <div style={{ fontSize: 14, fontWeight: 800, margin: "6px 0" }}>{Store.getPrograms().find((p) => p.id === assign.program_id).name}</div>
          {assign.note && <div style={{ fontSize: 12.5, marginBottom: 8 }}>{assign.note}</div>}
          {assign.program && (
            <div style={{ fontSize: 11.5, opacity: 0.75, marginBottom: 8 }}>
              <div>{tx("دي نسخة من برنامج مدربك وقت ما بعتهالك. تعديلاته بعد كده مش بتوصلها لوحدها.")}</div>
              {gaps?.dropped > 0 && <div>{txf("اتشال {0} تمرين مش موجود في مكتبتك.", [gaps.dropped])}</div>}
              {gaps?.droppedDays > 0 && <div>{txf("واتشال {0} يوم فضى بعد كده.", [gaps.droppedDays])}</div>}
            </div>
          )}
          <button type="button" className="btn btn-primary" style={{ width: "100%", padding: 9, borderRadius: 10 }}
            onClick={() => { Store.applyProgram(assign.program_id); toast(tx("اتطبّق البرنامج على جدولك ✅")); }}>{tx("تطبيق البرنامج")}</button>
        </div>
      )}

      {assign?.program && !Store.getPrograms().some((p) => p.id === assign.program_id) && (
        <div style={card} data-testid="coach-program-import-failed">
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 4 }}>{tx("برنامج من مدربك")}</div>
          <div dir="ltr" style={{ fontSize: 12, opacity: 0.7 }}>{assign.coach_email}</div>
          <div style={{ fontSize: 12.5, margin: "6px 0" }}>
            {imported?.reason === "no_days"
              ? tx("البرنامج اللي بعتهولك فيه تمارين مش موجودة في مكتبتك، فمفيش حاجة اتضافت. كلم مدربك.")
              : tx("مقدرناش نضيف البرنامج على جهازك.")}
          </div>
          {imported?.reason === "store" && /10/.test(imported.message || "") && <div style={{ fontSize: 12, marginBottom: 8 }}>{tx("لو عندك 10 برامج خاصة، امسح واحد وجرّب تاني.")}</div>}
          <button type="button" style={{ ...ghost, width: "100%" }} onClick={() => assign && setImported(importCoachProgram(assign))}>{tx("جرّب تاني")}</button>
        </div>
      )}

      {coach && (
        <>
          <div style={{ fontWeight: 800, fontSize: 13.5, margin: "16px 0 8px" }}>{tx("المتدربين")}</div>
          <div style={card}>
            <div className="edit-field"><label>{tx("ضيف متدرب بإيميله (لازم يكون مسجل في GYMAK)")}</label><input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <button type="button" className="btn btn-primary" style={{ width: "100%" }} disabled={!!pendingAction || !email.trim()} onClick={invite}>{tx("إرسال دعوة")}</button>
          </div>
          {trainees.length === 0 && <p className="notif-note">{tx("لسه مفيش متدربين.")}</p>}
          {trainees.length > 0 && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 10 }} data-testid="coach-summary">
                {[[tx("متدرب نشط"), sum.active, null], [tx("ماشيين كويس"), sum.ok, "ok"], [tx("محتاجين متابعة"), sum.watch, "watch"], [tx("واقفين"), sum.risk, "risk"]].map(([l, n, lv]) => (
                  <div key={l} style={{ ...card, marginBottom: 0, textAlign: "center", padding: "10px 4px" }}>
                    <b style={{ fontSize: 20, display: "block", color: lv ? LEVEL[lv][0] : "inherit" }}>{n}</b>
                    <span style={{ fontSize: 10.5, opacity: 0.75 }}>{l}</span>
                  </div>
                ))}
              </div>
              {(sum.avgLast7 != null || sum.pending > 0) && <p className="notif-note" style={{ marginTop: 0 }}>{sum.avgLast7 != null ? txf(`متوسط الأسبوع: {0} أيام تمرين من 7`, [sum.avgLast7]) : ""}{sum.avgLast7 != null && sum.pending > 0 ? " · " : ""}{sum.pending > 0 ? txf(`{0} دعوة في الانتظار`, [sum.pending]) : ""}</p>}
              {trainees.length > 4 && <div className="edit-field"><input placeholder={tx("دوّر باسم أو إيميل")} value={q} onChange={(e) => setQ(e.target.value)} /></div>}
            </>
          )}
          {list.map((t) => {
            const r = reports[t.id];
            const level = t.status === "active" ? attention(r) : "unknown";
            return (
              <div key={t.id} style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={dot(level)} />
                <div style={{ flex: 1, minWidth: 0 }} onClick={() => t.status === "active" && t.trainee_id && setOpen(t)}>
                  <div dir="ltr" style={{ fontSize: 13, fontWeight: 700 }}>{r?.name || t.trainee_email}</div>
                  <div style={{ fontSize: 11.5, opacity: 0.7 }}>{t.status === "pending" ? tx("في انتظار القبول") : r ? txf(`{0} · {1}/7 أيام، آخر تمرين {2}`, [LEVEL[level][1], r.last7, r.lastWorkout || tx("لسه")]) : "..."}</div>
                </div>
                <button type="button" style={ghost} disabled={!!pendingAction} onClick={() => revoke(t.id)}>{t.status === "pending" ? tx("إلغاء") : tx("إزالة")}</button>
              </div>
            );
          })}
        </>
      )}
      {open && <Detail trainee={open} onClose={() => setOpen(null)} />}
      <BottomNav />
    </>
  );
}
