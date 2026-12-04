import { tx } from "../../lib/i18n/tx";

// Owner numbers block: active / churned / new, plus the CSV export and who left.
// Pure presentation; the Admin page loads the data and owns the download.
export default function OwnerNumbers({ dash, onExport }) {
  return (
    <section data-testid="owner-numbers">
      <h2 style={{ fontSize: 18, marginTop: 26 }}>{tx("أرقام المستخدمين")}</h2>
      <p className="notif-note">{tx("نشط = ظهر جهاز له آخر 30 يوم أو اتحدّث ملفه على السيرفر. ساب التطبيق = مفيش أي أثر ليه آخر 30 يوم.")}</p>
      {dash ? <>
        <div className="th-stats ad-stats">
          <div><b>{dash.counts.active}</b><span>{tx("نشط آخر 30 يوم")}</span></div>
          <div><b>{dash.counts.away}</b><span>{tx("ساب التطبيق")}</span></div>
          <div><b>{dash.counts.new7}</b><span>{tx("حساب جديد آخر 7 أيام")}</span></div>
        </div>
        <button type="button" className="btn btn-primary" style={{ marginTop: 10 }} onClick={onExport}>{tx("تصدير Excel (CSV)")}</button>
        {dash.counts.away > 0 && <div style={{ marginTop: 14 }}>
          <h3 style={{ fontSize: 15 }}>{tx("اللي سابوا التطبيق")}</h3>
          {dash.rows.filter((r) => r.state === "away").slice(0, 12).map((r) => (
            <div key={r.id} className="glass ad-msg" style={{ padding: "10px 12px" }}>
              <div className="ad-meta"><b>{r.name || tx("مستخدم")}</b><span dir="ltr">{r.username ? "@" + r.username : ""}</span></div>
              <p className="notif-note" style={{ margin: 0 }}>{tx("آخر ظهور:")} <bdi dir="ltr">{r.lastSeen ? String(r.lastSeen).slice(0, 10) : "—"}</bdi></p>
            </div>
          ))}
        </div>}
      </> : <p className="notif-note">{tx("أرقام المستخدمين مش متاحة دلوقتي.")}</p>}
    </section>
  );
}
