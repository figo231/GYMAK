import { useRouteError, useNavigate } from "react-router-dom";
import { tx } from "../lib/i18n/tx";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Icon from "./ui/Icons";

export default function RouteError() {
  const error = useRouteError();
  try { window.__gymakRenderFailed = true; } catch {}
  const navigate = useNavigate();

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.error("[gymak] route error:", error);
  }

  return (
    <>
      <div className="bg-ambient" />
      <div className="app" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100dvh", padding: "var(--sp-5) var(--sp-4)" }}>
        <Card pad style={{ maxWidth: 380, width: "100%", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--sp-2)", padding: "var(--sp-6) var(--sp-5)" }}>
          <span style={{ width: 58, height: 58, borderRadius: "var(--r-pill)", display: "grid", placeItems: "center", background: "rgba(var(--acc-rgb), .12)", color: "var(--accent-solid)" }}>
            <Icon name="spark" size={28} />
          </span>
          <h1 style={{ fontSize: "var(--fs-section)", fontWeight: "var(--fw-bold)", margin: 0 }}>{tx("الصفحة دي مش شغالة دلوقتي")}</h1>
          <p style={{ fontSize: "var(--fs-body)", color: "var(--text-secondary)", lineHeight: "var(--lh-normal)", margin: 0 }}>
            {tx("بياناتك محفوظة على جهازك. جرب ترجع للصفحة الرئيسية.")}
          </p>
          <Button block style={{ marginTop: "var(--sp-3)" }} onClick={() => navigate("/")}>
            {tx("رجوع للصفحة الرئيسية")}
          </Button>
        </Card>
      </div>
    </>
  );
}
