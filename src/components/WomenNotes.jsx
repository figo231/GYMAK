import { isEn } from "../lib/i18n/lang";
import { WOMEN_NOTES, WOMEN_NOTES_GATE_AR, WOMEN_NOTES_GATE_EN } from "../lib/content/womenNotes";
import ScienceLink from "./ScienceLink";
import "./womenNotes.css";

// Collapsed by default: it is context, not a step the user has to read.
export default function WomenNotes() {
  const en = isEn();
  return (
    <details className="women-notes" data-testid="women-notes">
      <summary>{en ? "Notes for women" : "ملاحظات للنساء"}</summary>
      <div className="women-notes-body">
        {WOMEN_NOTES.map((n) => (
          <article key={n.id} className="women-note">
            <h4>{en ? n.titleEn : n.titleAr}</h4>
            <p>{en ? n.bodyEn : n.bodyAr}</p>
            <a href={n.source.url} target="_blank" rel="noopener noreferrer">{n.source.label}</a>
            <ScienceLink cardId={n.cardId} />
          </article>
        ))}
        <p className="women-notes-gate">{en ? WOMEN_NOTES_GATE_EN : WOMEN_NOTES_GATE_AR}</p>
      </div>
    </details>
  );
}
