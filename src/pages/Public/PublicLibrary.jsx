import { useMemo, useState } from "react";
import cards from "../../data/scienceCards.json";
import { isEn } from "../../lib/i18n/lang";
import { PublicTop, PublicDock, PublicFoot, PublicCta, APK_HREF } from "./PublicShell";
import InstagramLink from "./InstagramLink";

// Public, read-only Science Library. Same cards as the app, bundled in,
// so it opens offline and needs no account.
// Copy rule: no verification percentage and no count of checked cards here. The
// per-card verification record lives in docs/science-library-verification.md,
// and it does not support a single figure for every card on the page.

const FIELDS = [
  ["all", "الكل", "All"],
  ["nutrition", "تغذية", "Nutrition"],
  ["weight", "وزن", "Weight"],
  ["protein", "بروتين", "Protein"],
  ["training", "تدريب", "Training"],
  ["cardio", "كارديو", "Cardio"],
  ["sleep", "نوم", "Sleep"],
  ["body", "الجسم", "Body"],
  ["injury", "إصابات", "Injury"],
  ["habits", "عادات", "Habits"],
  ["supplements", "مكملات", "Supplements"],
  ["hydration", "مية", "Water"],
  ["ramadan", "رمضان", "Ramadan"],
];

export default function PublicLibrary() {
  const en = isEn();
  const [q, setQ] = useState("");
  const [field, setField] = useState("all");
  const counts = useMemo(() => {
    const m = { all: cards.length };
    for (const c of cards) m[c.field] = (m[c.field] || 0) + 1;
    return m;
  }, []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return cards.filter((c) => (field === "all" || c.field === field) &&
      (!s || [c.title, c.authors, c.summary, c.used, c.org].join(" ").toLowerCase().includes(s)));
  }, [q, field]);

  return (
    <div className="pub" dir={en ? "ltr" : "rtl"} data-testid="public-library">
      <div className="pub-glow" />
      <PublicTop en={en} />
      <main className="pub-wrap">
        <section className="pub-hero">
          <span className="pub-eyebrow">{en ? "GYMAK Science Library" : "مكتبة GYMAK العلمية"}</span>
          <h1 className="pub-h1">{en ? <>Every number in the app has <em>a source</em></> : <>كل رقم في التطبيق وراه <em>مصدر</em></>}</h1>
          <p className="pub-sub">{en
            ? "The references behind the calorie target, the protein number, the sleep advice and the training notes. Every card links to the original it came from. Read the whole library here, no account."
            : "المراجع اللي ورا هدف السعرات ورقم البروتين ونصايح النوم وملاحظات التمرين. كل كارت فيه لينك الأصل اللي اترجع له. اقرا المكتبة كلها من هنا، من غير حساب."}</p>
          <div className="pub-stats">
            <div className="pub-stat"><b>{cards.length}</b><span>{en ? "references" : "مرجع"}</span></div>
            <div className="pub-stat"><b>{Object.keys(counts).length - 1}</b><span>{en ? "fields" : "مجال"}</span></div>
            <div className="pub-stat"><b>0</b><span>{en ? "ads" : "إعلانات"}</span></div>
          </div>
          <div className="pub-actions">
            <a className="pub-cta" href={APK_HREF}>{en ? "Get the app" : "حمّل التطبيق"}</a>
            <a className="pub-ghost" href="/updates">{en ? "What's new" : "الجديد في التطبيق"}</a>
          </div>
        </section>

        <div className="pub-tools">
          <input className="pub-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? "Search the library" : "دور في المكتبة"} aria-label={en ? "Search" : "بحث"} />
          <div className="pub-chips">
            {FIELDS.filter(([id]) => id === "all" || counts[id]).map(([id, ar, eng]) => (
              <button key={id} type="button" className={"pub-chip" + (field === id ? " on" : "")} onClick={() => setField(id)}>
                {en ? eng : ar} {counts[id] ? `· ${counts[id]}` : ""}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 && <p className="pub-empty">{en ? "Nothing matches that search." : "مفيش حاجة بالبحث ده."}</p>}
        <div className="pub-grid">
          {list.map((c) => (
            <article className="pub-card" key={c.id}>
              <div className="pub-meta"><span>{c.type}</span><span dir="ltr">{c.year || ""}</span></div>
              <h3 dir="auto">{c.title}</h3>
              <p className="pub-by" dir="auto">{c.authors} · {c.venue}</p>
              <p className="pub-sum">{c.summary}</p>
              <p className="pub-use">{c.used}</p>
              <a className="pub-src" href={c.url} target="_blank" rel="noopener noreferrer">{en ? "Open the source" : "افتح المصدر"} ↗</a>
            </article>
          ))}
        </div>

        <section className="pub-follow">
          <div>
            <b>{en ? "New on Instagram" : "جديدنا على انستجرام"}</b>
            <small>{en ? "Tips, plans and training clips" : "نصايح وخطط وكليبات تمرين"}</small>
          </div>
          <InstagramLink en={en} withText />
        </section>
        <PublicCta en={en} />
        <PublicFoot en={en} />
      </main>
      <PublicDock en={en} />
    </div>
  );
}
