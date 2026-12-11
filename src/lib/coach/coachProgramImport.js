import Store from "../store/gymakStore";
import { importPlan, programSnapshot } from "./programSnapshot";

/**
 * Whether this device already has the assigned program in its own list.
 * That list is exactly what the app can show and apply: built-in programs for
 * this user's gender plus this user's own custom programs.
 */
export function isProgramAvailable(programId, store = Store) {
  return !!programId && store.getPrograms().some((p) => p.id === programId);
}

/**
 * Imports the program body a coach sent, once, into this device.
 * Returns what happened so the screen can say it instead of guessing:
 *   none     - nothing to import (a built-in program, or the row has no body)
 *   present  - already on this device (a re-send does not overwrite the copy)
 *   imported - saved now; dropped / droppedDays say what could not come along
 *   failed   - nothing was saved; reason is "no_days" (nothing usable) or
 *              "store" (the store refused, e.g. the 10-program limit)
 */
export function importCoachProgram(assignment, store = Store) {
  if (!assignment || !assignment.program_id || !assignment.program) {
    return { status: "none", dropped: 0, droppedDays: 0 };
  }
  if (isProgramAvailable(assignment.program_id, store)) {
    return { status: "present", dropped: 0, droppedDays: 0 };
  }
  const known = new Set(store.getExercises().map((e) => e.id));
  const plan = importPlan(assignment.program, known);
  if (!plan.days.length) {
    return { status: "failed", reason: "no_days", dropped: plan.dropped, droppedDays: plan.droppedDays };
  }
  try {
    // The id is kept so the coach's assignment, the card and "تطبيق البرنامج"
    // all point at the same program. The store validates and sanitises again.
    store.saveCustomProgram({ id: assignment.program_id, name: plan.name, days: plan.days });
  } catch (e) {
    return {
      status: "failed", reason: "store", message: e?.message || "",
      dropped: plan.dropped, droppedDays: plan.droppedDays,
    };
  }
  return { status: "imported", dropped: plan.dropped, droppedDays: plan.droppedDays };
}

/**
 * What the coach actually sends for a picked program.
 * Built-in programs keep sending only their id; a custom program also carries
 * its body, because the trainee has no way to look the id up.
 */
export function assignmentPayload(programId, store = Store) {
  const custom = (store.getCustomPrograms() || []).find((p) => p.id === programId);
  return { programId, program: custom ? programSnapshot(custom) : null };
}
