import "./ui.css";
import Icon from "./Icons";

export default function ListRow({ leading, title, sub, end, onClick, className = "", as: Tag }) {
  const Comp = Tag || (onClick ? "button" : "div");
  return (
    <Comp className={["ui-row", className].filter(Boolean).join(" ")} onClick={onClick} type={Comp === "button" ? "button" : undefined}>
      {leading}
      <span className="ui-row__body">
        <span className="ui-row__title">{title}</span>
        {sub && <span className="ui-row__sub">{sub}</span>}
      </span>
      <span className="ui-row__end">{end ?? (onClick ? <Icon name="chevron" size={18} /> : null)}</span>
    </Comp>
  );
}
