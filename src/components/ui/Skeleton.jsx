import "./ui.css";

export function Skeleton({ variant = "text", width, height, className = "", style }) {
  const cls = ["ui-sk", variant !== "custom" && `ui-sk--${variant}`, className].filter(Boolean).join(" ");
  return <div className={cls} style={{ width, height, ...style }} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3 }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="ui-sk ui-sk--text" style={{ width: i === lines - 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}

export default Skeleton;
