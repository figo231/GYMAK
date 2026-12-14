// One-time ask, after the tour, for the starting program: weight and daily
// activity in, one of the app's ready-made programs out. Skippable, and the
// answers stay on this device. It never shows when a program is already running
// (nothing to set up) or when this account has answered it before.
import { useEffect, useState } from "react";
import { canTakeFirstRun, markFirstRunDone, releaseFirstRun, takeFirstRun } from "../lib/firstRun";
import { router } from "../router";
import { useAuth } from "../hooks/useAuth";
import Store from "../lib/store/gymakStore";
import { loadStarterSetup, saveStarterSetup, starterSetupNeeded } from "../lib/starterProgramDraft";
import { tx } from "../lib/i18n/tx";

const SETUP_PATH = "/programs/setup";

function rememberAsked(owner) {
  try {
    const cur = loadStarterSetup(owner);
    saveStarterSetup(owner, {
      answers: cur ? cur.answers : {},
      step: cur ? cur.step : 0,
      status: "asked",
      programId: cur ? cur.programId : null,
    });
  } catch { /* storage full or blocked: the ask simply shows again next open */ }
}

export default function StarterSetupAsk() {
  const { user, isPasswordRecovery } = useAuth();
  const [open, setOpen] = useState(false);
  const id = user?.id;

  useEffect(() => {
    setOpen(false);
    if (!id || isPasswordRecovery) return;
    let live = true, tries = 0, timer;
    const check = () => {
      if (!live) return;
      if (!starterSetupNeeded(id)) { markFirstRunDone("starter"); return; }
      // A program is already running: nothing to set up, and the answer is
      // still one tap away from حسابي ← برنامج البداية.
      if (Store.getActiveProgram()) { rememberAsked(id); markFirstRunDone("starter"); return; }
      const busy = location.pathname.startsWith("/auth") || location.pathname.startsWith(SETUP_PATH)
        || document.querySelector('[role="dialog"],[role="alertdialog"],.guest-import-review,.nask');
      // The transfer and notification steps come first; wait for their turn.
      if (busy || !canTakeFirstRun("starter")) { if (++tries < 24) timer = setTimeout(check, 3000); return; }
      if (!takeFirstRun("starter")) { if (++tries < 24) timer = setTimeout(check, 3000); return; }
      setOpen(true);
    };
    timer = setTimeout(check, 2500);
    return () => { live = false; clearTimeout(timer); };
  }, [id, isPasswordRecovery]);

  if (!open) return null;

  return (
    <div className="modal-backdrop open" style={{ zIndex: 10005 }}>
      <section className="edit-sheet" role="dialog" aria-modal="true" aria-labelledby="starter-ask-title">
        <h2 id="starter-ask-title">{tx("نظبطلك برنامج بداية؟")}</h2>
        <p className="notif-note">{tx("سؤالين بس: وزنك ونشاطك اليومي، ونجهزلك برنامج من برامج التطبيق. تقدر تخطيها في أي وقت، وإجاباتك بتفضل على جهازك.")}</p>
        <div className="edit-sheet-actions">
          <button type="button" onClick={() => { rememberAsked(id); setOpen(false); releaseFirstRun("starter"); markFirstRunDone("starter"); }}>{tx("بعدين")}</button>
          <button type="button" onClick={() => { setOpen(false); releaseFirstRun("starter"); markFirstRunDone("starter"); router.navigate(SETUP_PATH); }}>{tx("يلا نبدأ")}</button>
        </div>
      </section>
    </div>
  );
}
