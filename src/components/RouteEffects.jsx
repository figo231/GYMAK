import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { titleForPath, ownsTitle } from "../lib/routeTitles";

// On a new page: set the tab title and start at the top. Back/forward keep the browser's own scroll.
export default function RouteEffects() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (!ownsTitle(pathname)) document.title = titleForPath(pathname);
    if (type !== "POP") { try { window.scrollTo(0, 0); } catch { /* jsdom */ } }
  }, [pathname, type]);
  return null;
}
