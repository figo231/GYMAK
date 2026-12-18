import "./ui.css";
import Icon from "./Icons";

export default function Toast({ open, text, tone = "success", icon }) {
  if (!open || !text) return null;
  return (
    <div className="ui-toast" role="status" aria-live="polite">
      <Icon name={icon || (tone === "success" ? "check" : "bell")} size={18} />
      <span>{text}</span>
    </div>
  );
}
