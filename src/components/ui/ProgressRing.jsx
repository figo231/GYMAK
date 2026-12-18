import "./ui.css";

export default function ProgressRing({ value = 0, max = 100, size = 96, thickness = 10, caption, className = "" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={["ui-ring", className].filter(Boolean).join(" ")} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ui-ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={thickness} />
        <circle className="ui-ring__value" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={thickness}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ui-ring__label">
        <div>
          <div className="ui-ring__num">{Math.round(pct)}%</div>
          {caption && <div className="ui-ring__cap">{caption}</div>}
        </div>
      </div>
    </div>
  );
}
