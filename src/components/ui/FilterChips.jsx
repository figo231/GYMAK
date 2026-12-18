import "./ui.css";

/* Horizontal scrolling filter row. Keeps the page's own filter state. */
export default function FilterChips({ items = [], value, onChange, className = "", label = "فلاتر" }) {
  return (
    <div className={["ui-filters", className].filter(Boolean).join(" ")} role="tablist" aria-label={label}>
      {items.map((it) => {
        const key = it.key ?? it.value ?? it;
        const text = it.label ?? it;
        return (
          <button key={key} type="button" role="tab" aria-selected={key === value}
            className="ui-filter" onClick={() => onChange?.(key)}>
            {text}
          </button>
        );
      })}
    </div>
  );
}
