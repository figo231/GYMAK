import { Link, useLocation, useNavigate } from "react-router-dom";
import { tx } from "../../lib/i18n/tx";
import BottomNav from "../../components/layout/BottomNav";

/* A mistyped or dead link used to land on the home screen with no explanation,
   which is how a stale link stays unnoticed. Say what happened and offer the way
   back. */
export default function NotFound() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <>
      <div className="bg-ambient" />
      <div className="app not-found" data-testid="not-found">
        <div className="glass" style={{ padding: 24, textAlign: "center", marginTop: 40 }}>
          <div className="nf-code" dir="ltr">404</div>
          <h1 style={{ fontSize: 20, margin: "10px 0 8px" }}>{tx("الصفحة دي مش موجودة")}</h1>
          <p style={{ fontSize: 13.5, lineHeight: 1.9, color: "var(--text-secondary)", margin: "0 0 6px" }}>
            {tx("يمكن اللينك قديم أو فيه غلطة في الكتابة.")}
          </p>
          <p dir="ltr" style={{ fontSize: 12, color: "var(--text-dim)", margin: "0 0 20px", overflowWrap: "anywhere" }}>{pathname}</p>
          <div style={{ display: "grid", gap: 10 }}>
            <Link className="btn btn-primary" to="/" style={{ textAlign: "center" }}>{tx("الرئيسية")}</Link>
            <button type="button" className="btn" onClick={() => navigate(-1)}>{tx("رجوع للصفحة اللي قبلها")}</button>
          </div>
        </div>
      </div>
      <BottomNav />
    </>
  );
}
