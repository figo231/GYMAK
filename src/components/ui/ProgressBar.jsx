import "./ui.css";

export default function ProgressBar({ value = 0, max = 100, tone = "accent", className = "", label }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const cls = ["ui-bar", tone !== "accent" && `ui-bar--${tone}`, className].filter(Boolean).join(" ");
  return (
    <div className={cls} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="ui-bar__fill" style={{ width: pct + "%" }} />
    </div>
  );
}
