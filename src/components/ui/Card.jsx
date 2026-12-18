import "./ui.css";

export default function Card({ as: Tag = "div", pad = false, strong = false, flat = false, glow = false, tap = false, className = "", children, ...rest }) {
  const cls = ["ui-card", pad && "ui-card--pad", strong && "ui-card--strong", flat && "ui-card--flat", glow && "ui-card--glow", tap && "ui-card--tap", className]
    .filter(Boolean).join(" ");
  return <Tag className={cls} {...rest}>{children}</Tag>;
}
