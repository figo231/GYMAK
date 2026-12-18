import "./ui.css";
import Icon from "./Icons";
import Button from "./Button";

/* Empty state. Keeps the original API (type / title / subtitle / ctaLabel /
   onCta / compact) so existing pages need no changes. */
const TYPES = { search: "search", chat: "chat", dumbbell: "dumbbell", trophy: "trophy", water: "water", food: "food" };

export default function EmptyState({ type = "dumbbell", icon, title, subtitle, text, ctaLabel, onCta, action, compact = false, className = "" }) {
  const body = subtitle || text;
  return (
    <div className={["ui-empty", className].filter(Boolean).join(" ")} style={compact ? { padding: "var(--sp-5) var(--sp-4)" } : undefined}>
      <span className="ui-empty__icon" style={compact ? { width: 44, height: 44 } : undefined}>
        <Icon name={icon || TYPES[type] || "dumbbell"} size={compact ? 22 : 26} />
      </span>
      {title && <p className="ui-empty__title">{title}</p>}
      {body && <p className="ui-empty__text">{body}</p>}
      {ctaLabel && <Button variant="soft" onClick={onCta}>{ctaLabel}</Button>}
      {action}
    </div>
  );
}
