import { useEffect } from "react";
import "./ui.css";
import Icon from "./Icons";

export default function Sheet({ open, onClose, title, children, footer, label = "نافذة" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="ui-scrim ui-scrim--bottom" onClick={onClose} role="dialog" aria-modal="true" aria-label={label}>
      <div className="ui-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ui-sheet__grip" />
        <div className="ui-sheet__head">
          <h2 className="ui-sheet__title">{title}</h2>
          <button type="button" className="ui-btn ui-btn--icon" onClick={onClose} aria-label="إغلاق"><Icon name="close" size={18} /></button>
        </div>
        {children}
        {footer && <div style={{ marginTop: "var(--sp-5)" }}>{footer}</div>}
      </div>
    </div>
  );
}
