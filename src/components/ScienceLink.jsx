import { Link } from "react-router-dom";
import { isEn } from "../lib/i18n/lang";

// In-app pointer from a tip or note to the exact library card that backs it.
// The data ships inside the app, so the link works offline; only the external
// source link inside the card needs a network.
export default function ScienceLink({ cardId, className = "" }) {
  if (!cardId) return null;
  return (
    <Link className={"science-link " + className} to={"/science?card=" + encodeURIComponent(cardId)} data-card={cardId}>
      {isEn() ? "Source in the Science Library" : "المصدر في المكتبة العلمية"}
    </Link>
  );
}
