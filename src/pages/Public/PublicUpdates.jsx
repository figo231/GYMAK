import changelog from "../../data/changelog.json";
import { isEn } from "../../lib/i18n/lang";
import { PublicTop, PublicDock, PublicFoot, PublicCta, APK_HREF } from "./PublicShell";
import InstagramLink from "./InstagramLink";

// Public, read-only "what's new". Built from the same changelog file the in-app
// page uses, so the two can never tell different stories.
export default function PublicUpdates() {
  const en = isEn();
  const releases = changelog.releases;
  return (
    <div className="pub" dir={en ? "ltr" : "rtl"} data-testid="public-updates">
      <div className="pub-glow" />
      <PublicTop en={en} />
      <main className="pub-wrap">
        <section className="pub-hero">
          <span className="pub-eyebrow">{en ? "What's new" : "الجديد في التطبيق"}</span>
          <h1 className="pub-h1">{en ? <>The app keeps <em>moving</em></> : <>التطبيق <em>بيتطور</em> كل أسبوع</>}</h1>
          <p className="pub-sub">{en
            ? "The latest app releases, newest first, in plain words. No account needed to read it."
            : "أحدث إصدارات التطبيق، الأحدث الأول، بكلام واضح. مش محتاج حساب عشان تقرا."}</p>
          {releases[0] && <p className="pub-sub" style={{ marginTop: -8, opacity: 0.75, fontSize: 13 }}>{en ? `Last release: ${releases[0].date}` : `آخر إصدار: ${releases[0].date}`}</p>}
          <div className="pub-actions">
            <a className="pub-cta" href={APK_HREF}>{en ? "Get the app" : "حمّل التطبيق"}</a>
            <a className="pub-ghost" href="/library">{en ? "Science Library" : "المكتبة العلمية"}</a>
          </div>
        </section>

        <div style={{ paddingTop: 6 }}>
          {releases.map((r, i) => (
            <article className={"pub-release" + (i === 0 ? " latest" : "")} key={r.version}>
              {i === 0 && <span className="pub-tag">{en ? "Latest" : "أحدث إصدار"}</span>}
              <div className="pub-relhead">
                <h3 dir="ltr">{r.version}</h3>
                <span dir="ltr">{r.date}</span>
              </div>
              <ul>{(en ? r.en : r.ar).map((line, k) => <li key={k}>{line}</li>)}</ul>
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
        <PublicCta en={en} title={en ? "Everything above is in the app" : "كل اللي فوق ده جوه التطبيق"} sub={en ? "Free on Android. Install it and try it with your own numbers." : "مجاني على أندرويد. نزّله وجربه بأرقامك."} />
        <PublicFoot en={en} />
      </main>
      <PublicDock en={en} />
    </div>
  );
}
