import { useState } from "react";
import { isEn } from "../lib/i18n/lang";
import { WOMEN_NOTES, WOMEN_NOTES_GATE_AR, WOMEN_NOTES_GATE_EN } from "../lib/content/womenNotes";
import { MAX_NOTE, clearNote, loadNote, saveNote } from "../lib/womenNote";
import { tx, txf } from "../lib/i18n/tx";
import ScienceLink from "./ScienceLink";
import "./womenNotes.css";

// Collapsed by default: it is context, not a step the user has to read.
// The note is hers, on this device only: it is written and read here, and it
// never predicts a cycle or changes a plan.
export default function WomenNotes() {
  const en = isEn();
  const [draft, setDraft] = useState(() => loadNote());
  const [status, setStatus] = useState("");
  const saved = loadNote();

  function save() {
    const v = saveNote(draft);
    setStatus(v === null ? tx("مقدرناش نحفظ الملاحظة على الجهاز. جرّب تاني.") : tx("اتحفظت على جهازك بس."));
  }
  function clear() {
    if (!clearNote()) { setStatus(tx("مقدرناش نمسح الملاحظة. جرّب تاني.")); return; }
    setDraft("");
    setStatus(tx("اتمسحت الملاحظة."));
  }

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
        <article className="women-note" data-testid="women-note-private">
          <h4>{tx("ملاحظتك الخاصة")}</h4>
          <p>{tx("اكتبي الطاقة والأعراض اللي حاسة بيها. الملاحظة على جهازك بس، ومفيش توقع للدورة ولا تغيير تلقائي في خطتك.")}</p>
          <textarea
            className="women-note-input"
            value={draft}
            maxLength={MAX_NOTE}
            rows={3}
            aria-label={tx("ملاحظتك عن الطاقة والأعراض")}
            placeholder={tx("مثال: طاقة أقل أول يومين، ونوم قليل.")}
            onChange={(e) => { setDraft(e.target.value); setStatus(""); }}
          />
          <div className="women-note-actions">
            <button type="button" className="btn" onClick={save} disabled={!draft.trim()}>{tx("احفظ الملاحظة")}</button>
            <button type="button" className="btn" onClick={clear} disabled={!saved && !draft}>{tx("امسح الملاحظة")}</button>
          </div>
          {status && <p className="women-note-status" role="status">{status}</p>}
          {saved && <p className="women-note-saved">{txf(`محفوظة على الجهاز: {0} حرف`, [saved.length])}</p>}
        </article>
        <p className="women-notes-gate">{en ? WOMEN_NOTES_GATE_EN : WOMEN_NOTES_GATE_AR}</p>
      </div>
    </details>
  );
}
