import "./ui.css";

export default function Field({ as: Control = "input", label, hint, error, id, className = "", textarea = false, ...rest }) {
  const Tag = textarea ? "textarea" : Control;
  const cls = textarea ? "ui-textarea" : "ui-input";
  const inputId = id || rest.name;
  return (
    <div className={["ui-field", className].filter(Boolean).join(" ")}>
      {label && <label className="ui-field__label" htmlFor={inputId}>{label}</label>}
      <Tag id={inputId} className={cls} aria-invalid={error ? "true" : undefined} {...rest} />
      {error ? <span className="ui-field__err">{error}</span> : hint ? <span className="ui-field__hint">{hint}</span> : null}
    </div>
  );
}
