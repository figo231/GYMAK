import { WOMEN_EXERCISES } from "../../lib/content/womenContent";
const WOMEN_IDS = new Set(WOMEN_EXERCISES.map(e => e.id));
import ExerciseAnim, { hasExerciseAnim } from "../../components/ExerciseAnim";
import { useExerciseMedia } from "../../lib/exerciseMedia";

const MUSCLE_ART = new Set(["chest", "back", "shoulders", "arms", "legs", "core"]);

export default function ExerciseThumb({ exerciseId, localMedia, name = "", muscle = "" }) {
  const local = useExerciseMedia(exerciseId, !!localMedia);
  // In list rows the stock photos are white-background cutouts that read as a bright
  // rectangle on a dark card, so the muscle-group art stands in for them. A photo the
  // user uploaded themselves always wins.
  const groupArt = muscle && MUSCLE_ART.has(muscle) ? `/media/muscle-${muscle}.png` : null;
  return (
    <div className="ex-thumb" style={{ overflow: "hidden" }}>
      {local.url && local.kind === "video"
        ? <video className="ex-thumb-media" src={local.url + "#t=0.1"} muted playsInline preload="metadata" />
        : local.url && localMedia
          ? <img className="ex-thumb-media" src={local.url} alt={name} loading="lazy" decoding="async" />
          : groupArt
            ? <img className="ex-thumb-media ex-thumb-group" src={groupArt} alt="" loading="lazy" decoding="async" />
            : local.url
              ? <img className="ex-thumb-media" src={local.url} alt={name} loading="lazy" decoding="async" />
              : exerciseId && hasExerciseAnim(exerciseId)
                ? <ExerciseAnim exerciseId={exerciseId} still={!WOMEN_IDS.has(exerciseId)} alt={name} />
                : <span className="ex-thumb-placeholder" aria-hidden="true">🏋️</span>}
    </div>
  );
}
