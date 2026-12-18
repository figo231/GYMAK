import "./ui.css";

export default function Avatar({ src, name = "", size = 44, ring = false, className = "" }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
  return (
    <span className={["ui-avatar", ring && "ui-avatar--ring", className].filter(Boolean).join(" ")}
      style={{ width: size, height: size, fontSize: Math.round(size / 3) }}>
      {src ? <img src={src} alt={name} /> : initials}
    </span>
  );
}
