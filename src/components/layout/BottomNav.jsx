import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import { tx, txf } from "../../lib/i18n/tx";
import useChatUnread from "../../hooks/useChatUnread";
import Icon from "../ui/Icons";

const ITEMS = [
  { to: "/", end: true, key: "nav_home", fallback: "الرئيسية", match: ["/"], icon: <Icon name="home" size={21} /> },
  { to: "/exercises", key: "nav_train", fallback: "تدريب", match: ["/exercises", "/programs", "/exercise/", "/warmup"], icon: <Icon name="dumbbell" size={21} /> },
  { to: "/food", key: "nav_food", fallback: "أكل", match: ["/food", "/meal-plan"], icon: <Icon name="food" size={21} /> },
  { to: "/stats", key: "nav_progress", fallback: "تقدم", match: ["/stats", "/history", "/measurements", "/photos"], icon: <Icon name="chart" size={21} /> },
  { to: "/messages", key: "nav_chat", fallback: "دردشة", match: ["/messages", "/professionals"], icon: <Icon name="chat" size={21} /> },
  { to: "/profile", key: "nav_profile", fallback: "حسابي", match: ["/profile", "/account", "/coach", "/owner"], icon: <Icon name="user" size={21} /> },
];

function isOn(item, path) {
  if (item.match[0] === "/" && item.match.length === 1) return path === "/";
  return item.match.some((m) => (m.endsWith("/") ? path.startsWith(m) : path === m || path.startsWith(m + "/")));
}

export default function BottomNav() {
  const { pathname } = useLocation();
  // Total unread across conversations. It comes from the inbox counts, so the
  // tab and the list can never disagree, and it refreshes on focus and on the
  // inbox realtime channel.
  const unread = useChatUnread();
  const ref = useRef(null);

  // Publish the nav's real height so page padding can clear it on every screen
  // size, including phones where the labels wrap or the safe-area inset is big.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const apply = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) root.style.setProperty("--nav-h", h + "px");
    };
    apply();
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(apply);
      ro.observe(el);
    }
    window.addEventListener("resize", apply);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);
  return (
    <div className="bottom-nav bottom-nav-six" ref={ref}>
      <div className="bottom-nav-inner">
        {ITEMS.map((item) => {
          const badge = item.to === "/messages" ? unread : 0;
          return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={"nav-item" + (isOn(item, pathname) ? " active" : "")}
          >
            <span className="nav-icon-chip">{item.icon}{badge > 0 && <span className="nav-badge" aria-label={txf("{0} رسالة غير مقروءة", [badge])}>{badge > 99 ? "99+" : badge}</span>}</span>
            <span>{tx(item.fallback)}</span>
          </NavLink>
          );
        })}
      </div>
    </div>
  );
}
