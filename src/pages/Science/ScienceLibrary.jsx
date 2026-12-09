import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import cards from "../../data/scienceCards.json";
import { isEn } from "../../lib/i18n/lang";
import { DetailTopBar } from "../../components/layout/DetailShell";
import "./science.css";

// The in-app library: the same verified cards the welcome page shows, bundled
// with the app so it opens offline. No network, no account, nothing recorded.
export default function ScienceLibrary() {
  const en = isEn();
  const loc = useLocation();
  const focusId = new URLSearchParams(loc.search).get("card") || "";
  const [q, setQ] = useState("");
  // Each card's searchable text is built once. Rebuilding it inside the filter meant
  // re-joining and lower-casing the whole library on every keystroke.
  const hay = useMemo(() => cards.map((c) => [c.title, c.authors, c.summary, c.used, c.org].join(" ").toLowerCase()), []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const base = s
      ? cards.filter((c, i) => hay[i].includes(s))
      : cards;
    return focusId ? [...base].sort((a, b) => (b.id === focusId) - (a.id === focusId)) : base;
  }, [q, focusId, hay]);

  return (
    <div className="sc-page" dir={en ? "ltr" : "rtl"} data-testid="science-library">
      <DetailTopBar title={en ? "Science Library" : "المكتبة العلمية"} backTo="/profile" />
      <header className="sc-hero">
        <h1>{en ? "Every number has a source" : "كل رقم وراه مصدر"}</h1>
        <p>{en ? `${cards.length} references, checked one by one. Tap a card to open the original.` : `${cards.length} مرجع، كل واحد اتشاف لوحده. اضغط على أي كارت تفتح الأصل.`}</p>
      </header>
      <input className="sc-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? "Search the library" : "دور في المكتبة"} aria-label={en ? "Search" : "بحث"} />
      {list.length === 0 && <p className="sc-empty">{en ? "Nothing matches that search." : "مفيش حاجة بالبحث ده."}</p>}
      {list.map((c) => (
        <article key={c.id} id={"card-" + c.id} className={"sc-card glass" + (c.id === focusId ? " is-focus" : "")} data-card={c.id}>
          <div className="sc-meta"><span>{c.type}</span><span dir="ltr">{c.year || ""}</span></div>
          <h2 dir="auto">{c.title}</h2>
          <p className="sc-authors" dir="auto">{c.authors} · {c.venue}</p>
          <p className="sc-summary">{c.summary}</p>
          <p className="sc-used">{c.used}</p>
          {c.note && <p className="sc-note">{c.note}</p>}
          <a className="sc-src" href={c.url} target="_blank" rel="noopener noreferrer">{en ? "Open the source" : "افتح المصدر"}</a>
        </article>
      ))}
      <p className="sc-foot">{en ? "Back to " : "رجوع لـ"}<Link to="/profile">{en ? "your profile" : "حسابك"}</Link></p>
    </div>
  );
}
