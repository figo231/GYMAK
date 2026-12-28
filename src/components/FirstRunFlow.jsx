// First open of a signed-in account: three questions, a ready plan, four short
// screens, home. The device-data transfer and the notification ask keep their
// places in the first-run queue (lib/firstRun.js); this is the "setup" and
// "tour" steps.
import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import Store from "../lib/store/gymakStore";
import { canTakeFirstRun, markFirstRunDone, releaseFirstRun, subscribeFirstRun, takeFirstRun } from "../lib/firstRun";
import { starterSetupNeeded } from "../lib/starterProgramDraft";
import { markTourDone, tourDone } from "../lib/firstRunTour";
import { nextNudgeAt, saveNudgeAt } from "../lib/firstRunNudge";
import FirstRunSetup from "./FirstRunSetup";
import Onboarding from "./Onboarding";
import { FIRST_RUN_SLIDES } from "./onboardingSlides";
import { FIRST_RUN_SLIDES_EN } from "./onboardingSlidesEn";

const BUSY = '[role="dialog"],[role="alertdialog"],.guest-import-review,.nask';

export default function FirstRunFlow() {
  const { user, loading, isPasswordRecovery } = useAuth();
  const [phase, setPhase] = useState(null); // "setup" | "tour" | null
  const id = user?.id;

  useEffect(() => {
    setPhase(null);
    if (!id || loading || isPasswordRecovery) return;
    let live = true, tries = 0, timer;
    const gender = Store.getProfile().gender === "female" ? "female" : "male";

    const check = () => {
      if (!live) return;
      const needsSetup = starterSetupNeeded(id, localStorage, gender);
      const needsTour = !tourDone(id);
      if (!needsSetup && !needsTour) { markFirstRunDone("setup"); markFirstRunDone("tour"); return; }
      const step = needsSetup ? "setup" : "tour";
      const busy = location.pathname.startsWith("/auth") || document.querySelector(BUSY);
      if (busy || !canTakeFirstRun(step) || !takeFirstRun(step)) {
        if (++tries < 40) timer = setTimeout(check, 2500);
        return;
      }
      setPhase(step);
    };
    timer = setTimeout(check, 1200);
    const off = subscribeFirstRun(() => { if (live && !phase) { clearTimeout(timer); timer = setTimeout(check, 400); } });
    return () => { live = false; clearTimeout(timer); off(); if (phase) releaseFirstRun(phase); };
  }, [id, loading, isPasswordRecovery]);

  function finishSetup() {
    markFirstRunDone("setup");
    releaseFirstRun("setup");
    // The day-two nudge is set here, once, for tomorrow at the app's reminder
    // hour. It is cancelled the moment the person trains (NativeReminderLifecycle).
    try { saveNudgeAt(id, nextNudgeAt(new Date(), Store.getSettings().notifTime || "19:00")); } catch { /* storage full: no nudge */ }
    if (!tourDone(id) && takeFirstRun("tour")) { setPhase("tour"); return; }
    setPhase(null);
  }

  function finishTour() {
    markTourDone(id);
    markFirstRunDone("tour");
    releaseFirstRun("tour");
    setPhase(null);
  }

  if (!phase) return null;
  if (phase === "setup") return <FirstRunSetup owner={id} onDone={finishSetup} />;
  return <Onboarding onFinish={finishTour} slides={FIRST_RUN_SLIDES} slidesEn={FIRST_RUN_SLIDES_EN} label="جولة سريعة" />;
}
