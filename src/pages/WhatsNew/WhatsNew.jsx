import { isEn } from "../../lib/i18n/lang";
import { DetailTopBar } from "../../components/layout/DetailShell";
import changelog from "../../data/changelog.json";
import "./whatsNew.css";

// What changed, newest first, from a plain data file in the repo.
// The file is the single source: this page never invents an entry.
export default function WhatsNew() {
  const en = isEn();
  return (
    <div className="wn-page" dir={en ? "ltr" : "rtl"} data-testid="whats-new">
      <DetailTopBar title={en ? "What's new" : "الجديد في التطبيق"} backTo="/profile" />
      <header className="wn-hero">
        <h1>{en ? "What changed" : "اللي اتغير"}</h1>
        <p>{en ? "Updates in the app, newest first." : "تحديثات التطبيق، الأحدث الأول."}</p>
      </header>
      {changelog.releases.map((r) => (
        <article className="wn-card glass" key={r.version} data-version={r.version}>
          <div className="wn-head"><h2 dir="ltr">{r.version}</h2><span dir="ltr">{r.date}</span></div>
          <ul>{r[en ? "en" : "ar"].map((line, i) => <li key={i}>{line}</li>)}</ul>
        </article>
      ))}
    </div>
  );
}
