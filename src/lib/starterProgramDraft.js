// The first-run setup keeps its answers on this device, the way the diet wizard
// keeps its own (guidedDietDraft.js). Nothing here is pushed to the account or
// to the server: no weight leaves the phone.
//
// schema 1 was the old two-question starter (weight + daily activity). Those
// records still count as "this account has already been asked", so nobody who
// went through the old screen gets the new three-step one pushed at them again.
import { STARTER_DEFAULTS, validGoal, validLevel, validWeight } from "./starterProgram";

export const STARTER_STATUSES = ["draft", "asked", "done", "specialist", "kept_coach"];
export const STARTER_SCHEMA = 2;

export function starterKey(owner) {
  if (!owner) throw Error("sign_in_required");
  return "gymak_starter_setup_v1:" + owner;
}

function validAnswers(a, gender) {
  if (!a || typeof a !== "object") return false;
  if (!(a.goal === "" || validGoal(a.goal, gender))) return false;
  if (!(a.weight === "" || validWeight(a.weight))) return false;
  if (!(a.level === "" || validLevel(a.level))) return false;
  if (typeof a.medical !== "boolean") return false;
  return true;
}

export function validStarterSetup(x, gender) {
  return !!x && x.schema === STARTER_SCHEMA && STARTER_STATUSES.includes(x.status)
    && validAnswers(x.answers, gender)
    && Number.isInteger(x.step) && x.step >= 0 && x.step <= 2
    && (x.programId === null || typeof x.programId === "string");
}

// A schema-1 record from the old weight-and-activity screen. It is not edited
// here; it only tells the app this account has already had its first-run ask.
function legacyRecord(x) {
  if (!x || x.schema !== 1) return null;
  return {
    schema: 1,
    legacy: true,
    status: STARTER_STATUSES.includes(x.status) ? x.status : "asked",
    answers: { ...STARTER_DEFAULTS },
    step: 0,
    programId: typeof x.programId === "string" ? x.programId : null,
  };
}

export function loadStarterSetup(owner, storage = localStorage, gender) {
  const raw = storage.getItem(starterKey(owner));
  if (!raw) return null;
  let x;
  try { x = JSON.parse(raw); } catch { return null; }
  const old = legacyRecord(x);
  if (old) return old;
  return validStarterSetup(x, gender) ? x : null;
}

export function saveStarterSetup(owner, draft, storage = localStorage, gender) {
  const next = {
    schema: STARTER_SCHEMA,
    answers: { ...STARTER_DEFAULTS, ...((draft && draft.answers) || {}) },
    step: draft && Number.isInteger(draft.step) ? draft.step : 0,
    status: (draft && draft.status) || "draft",
    programId: draft && typeof draft.programId === "string" ? draft.programId : null,
    updatedAt: Date.now(),
  };
  if (!validStarterSetup(next, gender)) throw Error("invalid_starter_setup");
  const raw = JSON.stringify(next);
  storage.setItem(starterKey(owner), raw);
  if (storage.getItem(starterKey(owner)) !== raw) throw Error("starter_setup_save_failed");
  return next;
}

export function starterSetupStatus(owner, storage = localStorage, gender) {
  if (!owner) return "none";
  const d = loadStarterSetup(owner, storage, gender);
  return d ? d.status : "none";
}

// The first-run setup shows only when this account has never seen any version
// of it. Someone who skipped the old one is left alone (the home card offers it
// again in one tap).
export function starterSetupNeeded(owner, storage = localStorage, gender) {
  return starterSetupStatus(owner, storage, gender) === "none";
}
