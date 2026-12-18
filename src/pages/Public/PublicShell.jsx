import { Link } from "react-router-dom";
import "./publicPages.css";
import InstagramLink from "./InstagramLink";

// Shared chrome for the signed-out promo pages. Read only: no store, no auth,
// no writes, and every link here works without a session.
export const APK_HREF = "/download/GYMAK.apk";

export function PublicTop({ en }) {
  return (
    <header className="pub-top">
      <Link to="/welcome" className="pub-brand" aria-label="GYMAK">
        <span className="pub-mark">G</span>
        <span>GYMAK</span>
      </Link>
      <nav className="pub-nav">
        <Link to="/welcome">{en ? "Home" : "الرئيسية"}</Link>
        <Link to="/library">{en ? "Science Library" : "المكتبة العلمية"}</Link>
        <Link to="/updates">{en ? "What's new" : "الجديد"}</Link>
        <Link to="/preview">{en ? "Preview" : "معاينة"}</Link>
      </nav>
      <Link to="/welcome" className="pub-home">{en ? "Home" : "الرئيسية"}</Link>
      <InstagramLink en={en} />
      <a className="pub-cta" href={APK_HREF}>{en ? "Get the app" : "حمّل التطبيق"}</a>
    </header>
  );
}

export function PublicDock({ en }) {
  return (
    <div className="pub-dock">
      <div>
        <b>{en ? "GYMAK, free on Android" : "GYMAK مجانًا على أندرويد"}</b>
        <small>{en ? "Train, eat and track in one place" : "تمرين وأكل ومتابعة في مكان واحد"}</small>
      </div>
      <a className="pub-cta" href={APK_HREF}>{en ? "Download" : "نزّل الآن"}</a>
    </div>
  );
}

export function PublicFoot({ en }) {
  return (
    <footer className="pub-foot">
      <div>© GYMAK</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        <Link to="/welcome">{en ? "Home" : "الرئيسية"}</Link>
        <Link to="/library">{en ? "Science Library" : "المكتبة العلمية"}</Link>
        <Link to="/updates">{en ? "What's new" : "الجديد"}</Link>
        <Link to="/auth/register">{en ? "Create account" : "حساب جديد"}</Link>
        <Link to="/auth/login">{en ? "Sign in" : "دخول"}</Link>
        <InstagramLink en={en} withText />
      </div>
    </footer>
  );
}

export function PublicCta({ en, title, sub }) {
  return (
    <section className="pub-band">
      <h2>{title || (en ? "Start with GYMAK today" : "ابدأ مع GYMAK النهارده")}</h2>
      <p>{sub || (en ? "Free on Android. No account needed to read this page." : "مجاني على أندرويد. مش محتاج حساب عشان تقرا الصفحة دي.")}</p>
      <div className="pub-actions" style={{ justifyContent: "center" }}>
        <a className="pub-cta" href={APK_HREF}>{en ? "Download GYMAK" : "نزّل GYMAK"}</a>
        <Link className="pub-ghost" to="/auth/register">{en ? "Create an account" : "اعمل حساب"}</Link>
      </div>
    </section>
  );
}
