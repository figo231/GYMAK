import "./ui.css";
import Icon from "./Icons";
import Button from "./Button";

/* Media banner: image on one side, badge + title + line + CTA on the other.
   `media` is any node (img, picture, generated art). */
export default function Banner({ media, badge, badgeIcon = "trophy", title, line, cta, onCta, className = "" }) {
  return (
    <div className={["ui-banner", className].filter(Boolean).join(" ")}>
      <div className="ui-banner__media">{media}</div>
      <div className="ui-banner__body">
        {badge && (
          <span className="ui-banner__badge"><Icon name={badgeIcon} size={14} />{badge}</span>
        )}
        <div className="ui-banner__title">{title}</div>
        {line && <div className="ui-banner__line">{line}</div>}
        {cta && <Button size="sm" onClick={onCta}>{cta} <Icon name="play" size={13} /></Button>}
      </div>
    </div>
  );
}
