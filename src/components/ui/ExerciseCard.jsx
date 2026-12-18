import "./ui.css";
import Icon from "./Icons";

/* Exercise tile: media thumb, name, target muscle, sets/reps meta. */
export default function ExerciseCard({ media, name, muscle, sets, reps, onClick, className = "" }) {
  return (
    <div className={["ui-card", "ui-ex", className].filter(Boolean).join(" ")} onClick={onClick}
      role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="ui-ex__media">{media}</div>
      <div className="ui-ex__body">
        <div className="ui-ex__name"><Icon name="dumbbell" size={14} />{name}</div>
        <div className="ui-ex__muscle">{muscle}</div>
        <div className="ui-ex__meta">
          {sets && <span><Icon name="chart" size={12} />{sets}</span>}
          {reps && <span><Icon name="clock" size={12} />{reps}</span>}
        </div>
      </div>
    </div>
  );
}
