import "./ui.css";
import Icon from "./Icons";

export default function IconChip({ name, tone = "accent", size = 20, className = "" }) {
  const cls = ["ui-iconchip", tone !== "accent" && `ui-iconchip--${tone}`, className].filter(Boolean).join(" ");
  return <span className={cls}><Icon name={name} size={size} /></span>;
}
