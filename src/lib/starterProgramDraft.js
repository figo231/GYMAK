// The first-run setup keeps its answers on this device, the way the diet wizard
// keeps its own (guidedDietDraft.js). Nothing here is pushed to the account or
// to the server: no weight leaves the phone.
import { STARTER_DEFAULTS, validActivity, validWeight } from "./starterProgram";

export const STARTER_STATUSES = ["draft", "asked", "done", "specialist", "kept_coach"];

export function starterKey(owner) {
  if (!owner) throw Error("sign_in_required");
  return "gymak_starter_setup_v1:" + owner;
}

function validAnswers(a) {
  if (!a || typeof a !== "object") return false;
  if (!(a.weight === "" || validWeight(a.weight))) return false;
  if (!(a.activity === "" || validActivity(a.activity))) return false;
  if (typeof a.medical !== "boolean" || typeof a.ack !== "boolean") return false;
  return true;
}

export function validStarterSetup(x) {
  return !!x && x.schema === 1 && STARTER_STATUSES.includes(x.status)
    && validAnswers(x.answers)
    && Number.isInteger(x.step) && x.step >= 0 && x.step <= 2
    && (x.programId === null || typeof x.programId === "string");
}

export function loadStarterSetup(owner, storage = localStorage) {
  const raw = storage.getItem(starterKey(owner));
  if (!raw) return null;
  let x;
  try { x = JSON.parse(raw); } catch { return null; }
  return validStarterSetup(x) ? x : null;
}

export function saveStarterSetup(owner, draft, storage = localStorage) {
  const next = {
    schema: 1,
    answers: { ...STARTER_DEFAULTS, ...((draft && draft.answers) || {}) },
    step: draft && Number.isInteger(draft.step) ? draft.step : 0,
    status: (draft && draft.status) || "draft",
    programId: draft && typeof draft.programId === "string" ? draft.programId : null,
    updatedAt: Date.now(),
  };
  if (!validStarterSetup(next)) throw Error("invalid_starter_setup");
  const raw = JSON.stringify(next);
  storage.setItem(starterKey(owner), raw);
  if (storage.getItem(starterKey(owner)) !== raw) throw Error("starter_setup_save_failed");
  return next;
}

export function starterSetupStatus(owner, storage = localStorage) {
  if (!owner) return "none";
  const d = loadStarterSetup(owner, storage);
  return d ? d.status : "none";
}

// The first-run ask shows only when this account has never seen it.
export function starterSetupNeeded(owner, storage = localStorage) {
  return starterSetupStatus(owner, storage) === "none";
}
