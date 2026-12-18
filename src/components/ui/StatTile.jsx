import "./ui.css";
import Icon from "./Icons";
import ProgressBar from "./ProgressBar";

export default function StatTile({ icon, tone = "accent", label, value, unit, progress, max, hint, onClick, className = "" }) {
  const chipTone = tone === "accent" ? "cal" : tone;
  return (
    <div className={["ui-card", "ui-card--pad", "ui-stat", onClick && "ui-card--tap", className].filter(Boolean).join(" ")}
      onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="ui-stat__top">
        <span className="ui-stat__label">{label}</span>
        <span className={["ui-iconchip", `ui-iconchip--${chipTone}`].join(" ")}><Icon name={icon} size={18} /></span>
      </div>
      <div className="ui-stat__value">{value}{unit && <span className="ui-stat__unit">{unit}</span>}</div>
      {typeof progress === "number" && <ProgressBar value={progress} max={max} tone={tone} label={label} />}
      {hint && <div className="ui-stat__label">{hint}</div>}
    </div>
  );
}
