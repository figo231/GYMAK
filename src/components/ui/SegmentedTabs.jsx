import "./ui.css";

export default function SegmentedTabs({ tabs = [], value, onChange, className = "", label = "تبويبات" }) {
  return (
    <div className={["ui-seg", className].filter(Boolean).join(" ")} role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const key = t.key ?? t.value ?? t;
        const text = t.label ?? t;
        return (
          <button key={key} type="button" role="tab" className="ui-seg__btn"
            aria-selected={key === value} onClick={() => onChange?.(key)}>
            {text}
          </button>
        );
      })}
    </div>
  );
}
