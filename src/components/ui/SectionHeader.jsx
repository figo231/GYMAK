import "./ui.css";
import Icon from "./Icons";

export default function SectionHeader({ title, action, onAction, className = "" }) {
  return (
    <div className={["ui-section", className].filter(Boolean).join(" ")}>
      <h2 className="ui-section__title">{title}</h2>
      {action && (
        <button type="button" className="ui-section__action" onClick={onAction}>
          {action}<Icon name="chevron" size={16} />
        </button>
      )}
    </div>
  );
}
