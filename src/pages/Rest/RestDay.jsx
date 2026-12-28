import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Store from "../../lib/store/gymakStore";
import { useStoreVersion } from "../../hooks/useStoreVersion";
import { isEn } from "../../lib/i18n/lang";
import { daysWord } from "../../lib/repsWord";
import { DetailTopBar } from "../../components/layout/DetailShell";
import {
  MOBILITY_ROUTINE,
  MUSCLE_LABEL,
  MUSCLE_ORDER,
  REST_WINDOW_HOURS,
  lastTrainedByMuscle,
  mobilityMinutes,
  muscleStatus,
  recentlyTrained,
} from "../../lib/restDay";
import "./restDay.css";

const t = (ar, en) => (isEn() ? en : ar);

// Rest day, as a screen instead of an empty page: what was trained recently,
// whether each group is ready, and eight minutes of easy movement.
export default function RestDay() {
  useStoreVersion();
  const state = Store.get();
  const exercises = Store.getExercises();
  const logs = state.exerciseLogs || {};
  const byMuscle = useMemo(() => lastTrainedByMuscle(exercises, logs), [exercises, logs]);
  const waiting = recentlyTrained(byMuscle);
  const minutes = mobilityMinutes();
  const [done, setDone] = useState([]);
  const allDone = done.length === MOBILITY_ROUTINE.length;
  const lastLabel = (days) =>
    days === null || days === undefined
      ? t("لسه ماتدرّبش", "Not trained yet")
      : days === 0
        ? t("النهارده", "Today")
        : days === 1
          ? t("إمبارح", "Yesterday")
          : days === 2
            ? t("من يومين", "2 days ago")
            : t(`من ${days} ${daysWord(days)}`, `${days} days ago`);

  return (
    <div className="rest-day">
      <DetailTopBar title={t("يوم راحة", "Rest day")} backTo="/exercises" />
      <header className="rd-head">
        <p className="rd-eyebrow">{t("الراحة جزء من التمرين", "REST IS PART OF THE WORK")}</p>
        <h2>{t("إيه اللي محتاج راحة، وإيه اللي جاهز", "What needs a day, and what is ready")}</h2>
        <p className="rd-sub">
          {waiting.length
            ? t(
                `${waiting.map((w) => MUSCLE_LABEL[w.group][isEn() ? "en" : "ar"]).join("، ")} اتدربوا قريب، فسيبهم النهارده.`,
                `${waiting.map((w) => MUSCLE_LABEL[w.group].en).join(", ")} trained recently, so leave them today.`
              )
            : t("مفيش عضلة اتدربت في آخر يومين. تقدر تتمرن عادي أو تاخد يوم خفيف.", "No group was trained in the last two days. You can train normally or take an easy day.")}
        </p>
      </header>

      <section className="rd-map" aria-label={t("خريطة العضلات", "Muscle map")}>
        {MUSCLE_ORDER.map((group) => {
          const status = muscleStatus(byMuscle[group]);
          const tone = status.state === "needs_a_day" ? "wait" : status.state === "ready" ? "ok" : "new";
          return (
            <div className={`rd-group ${tone}`} key={group}>
              <div className="rd-group-top">
                <b>{MUSCLE_LABEL[group][isEn() ? "en" : "ar"]}</b>
                <i aria-hidden="true" />
              </div>
              <span>{lastLabel(status.days)}</span>
              <small>
                {status.state === "needs_a_day"
                  ? t("محتاجة يوم", "Needs a day")
                  : status.state === "ready"
                    ? t("جاهزة", "Ready")
                    : t("مفيش بيانات", "No data yet")}
              </small>
            </div>
          );
        })}
      </section>
      <p className="rd-note">
        {t(
          `نافذة ${REST_WINDOW_HOURS.min} لـ${REST_WINDOW_HOURS.max} ساعة بين تمرين العضلة وتمرينها تاني افتراض عملي في التطبيق، مش رقم من دراسة. لو حسيت بألم أو تعب غير معتاد، خد وقت أطول.`,
          `The ${REST_WINDOW_HOURS.min} to ${REST_WINDOW_HOURS.max} hour window between hard sessions for the same group is a practical default in this app, not a figure from a study. If you feel pain or unusual fatigue, take longer.`
        )}
      </p>

      <section className="rd-routine" aria-label={t("روتين حركة", "Mobility routine")}>
        <div className="rd-routine-head">
          <div>
            <p className="rd-eyebrow">{t("حركة خفيفة", "EASY MOVEMENT")}</p>
            <h3>{t(`${minutes} دقايق حركة`, `${minutes} minutes of movement`)}</h3>
          </div>
          <span className="rd-count">{done.length} {t("من", "of")} {MOBILITY_ROUTINE.length}</span>
        </div>
        <p className="rd-sub">
          {t(
            "روتين عام لتحريك المفاصل في يوم الراحة، مش علاج ومش إطالة قوية. وقف لو حسيت بألم.",
            "General movement for a day off. Not treatment, and not deep stretching. Stop if you feel pain."
          )}
        </p>
        <ol className="rd-list">
          {MOBILITY_ROUTINE.map((m) => {
            const isDone = done.includes(m.id);
            return (
              <li key={m.id} className={isDone ? "done" : ""}>
                <button
                  type="button"
                  onClick={() => setDone((d) => (d.includes(m.id) ? d.filter((x) => x !== m.id) : [...d, m.id]))}
                  aria-pressed={isDone}
                >
                  <b>{isDone ? "✓" : m.seconds + "s"}</b>
                  <span>
                    <strong>{isEn() ? m.en : m.ar}</strong>
                    <small>{isEn() ? m.enHow : m.arHow}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {allDone && <p className="rd-done">{t("خلصت الحركة. اشرب مية وارتاح.", "Movement done. Drink water and rest.")}</p>}
      </section>

      <Link className="rd-back" to="/exercises">{t("ارجع لتمارين النهارده", "Back to today's workout")}</Link>
    </div>
  );
}
