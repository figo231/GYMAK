import "./ui.css";

const VARIANTS = { primary: "ui-btn--primary", soft: "ui-btn--soft", ghost: "ui-btn--ghost", quiet: "ui-btn--quiet", danger: "ui-btn--danger" };

export default function Button({ variant = "primary", size, block = false, icon = false, className = "", children, type = "button", ...rest }) {
  const cls = ["ui-btn", VARIANTS[variant] || VARIANTS.primary, size && `ui-btn--${size}`, block && "ui-btn--block", icon && "ui-btn--icon", className]
    .filter(Boolean).join(" ");
  return <button type={type} className={cls} {...rest}>{children}</button>;
}
