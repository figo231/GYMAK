import "./ui.css";

export default function Chip({ variant = "default", icon = null, className = "", children, ...rest }) {
  const cls = ["ui-chip", variant === "accent" && "ui-chip--accent", variant === "solid" && "ui-chip--solid", className].filter(Boolean).join(" ");
  return <span className={cls} {...rest}>{icon}{children}</span>;
}
