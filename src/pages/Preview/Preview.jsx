import { Link } from "react-router-dom";
import { isEn } from "../../lib/i18n/lang";
import { getExerciseFrames } from "../../lib/exerciseImages";
import { PREVIEW_EXERCISES, PREVIEW_PROGRAMS, PREVIEW_NOTE_AR, PREVIEW_NOTE_EN } from "../../lib/content/previewTour";
import "./preview.css";

// Public, read-only: no auth, no store, no writes. It only shows what the app
// contains, so someone can look around before making an account.
export default function Preview() {
  const en = isEn();
  return (
    <div className="pv-page" dir={en ? "ltr" : "rtl"} data-testid="preview-page">
      <header className="pv-hero">
        <span className="pv-eyebrow">{en ? "GYMAK preview" : "نظرة على GYMAK"}</span>
        <h1>{en ? "See the app before you sign up" : "شوف التطبيق قبل ما تعمل حساب"}</h1>
        <p>{en ? PREVIEW_NOTE_EN : PREVIEW_NOTE_AR}</p>
      </header>

      <section className="pv-section">
        <h2>{en ? "Programs" : "البرامج"}</h2>
        <div className="pv-programs">
          {PREVIEW_PROGRAMS.map((p) => (
            <article className="pv-card" key={p.id}>
              <div className="pv-days"><b>{p.days}</b><span>{en ? "days" : "أيام"}</span></div>
              <div>
                <h3>{p.name}</h3>
                <p>{en ? p.lineEn : p.lineAr}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="pv-section">
        <h2>{en ? "Exercises" : "التمارين"}</h2>
        <div className="pv-ex-grid">
          {PREVIEW_EXERCISES.map((ex) => {
            const frame = (getExerciseFrames(ex.id) || [])[0];
            return (
              <figure className="pv-ex" key={ex.id}>
                {frame ? <img src={frame} alt={en ? ex.en : ex.ar} loading="lazy" /> : <div className="pv-ex-ph" />}
                <figcaption>{en ? ex.en : ex.ar}</figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="pv-section pv-cta">
        <p>{en ? "Ready to log your own training?" : "جاهز تسجّل تمرينك؟"}</p>
        <div className="pv-actions">
          <Link className="btn btn-primary" to="/auth/register">{en ? "Create an account" : "اعمل حساب"}</Link>
          <Link className="btn" to="/auth/login">{en ? "I already have one" : "عندي حساب"}</Link>
        </div>
      </section>
    </div>
  );
}
