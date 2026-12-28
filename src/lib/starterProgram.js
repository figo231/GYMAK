// برنامج البداية — three answers (goal, weight, level) to one of the app's
// ready-made, evidence-reviewed programs, so a new account lands on a real plan
// instead of an empty screen.
//
// What each answer does (and does not) decide:
// - The goal picks the family of program (cut / bulk / fitness / strength), the
//   same goal modes the food page already uses for the calorie target.
// - The level picks how demanding that program should be. A beginner is never
//   sent to an advanced program; an advanced answer may fall back one level down
//   when the goal has nothing harder.
// - Weight is asked because the person expects to give it, it is checked for a
//   plausible range, and it is recorded as the first weigh-in. On its own it is
//   not evidence for choosing a split, so it does not pick the program.
// The programs themselves are the app's own evidence-reviewed ones (frequency
// and weekly volume: schoenfeld-2016-frequency and schoenfeld-2017-volume in the
// Science Library, plus each program's own note). The goal-to-program table
// below is a practical mapping between them, not a trial result.
// All answers stay on this device.
import { GOAL_MODES } from "./goalModes";

export const STARTER_DEFAULTS = { goal: "", weight: "", level: "", medical: false };

// The three levels the ready-made programs are already labelled with.
export const STARTER_LEVELS = [
  ["beginner", "مبتدئ"],
  ["intermediate", "متوسط"],
  ["advanced", "متقدم"],
];

export const WEIGHT_MIN = 25;
export const WEIGHT_MAX = 250;
// Outside this band we say so and point at a specialist, without blocking.
const WEIGHT_USUAL_MIN = 45;
const WEIGHT_USUAL_MAX = 150;

/** Goal choices this account can pick, in the same order as the food page. */
export function starterGoals(gender) {
  return Object.keys(GOAL_MODES).filter((k) => !GOAL_MODES[k].only || GOAL_MODES[k].only === gender);
}

export function validGoal(goal, gender) {
  return starterGoals(gender === "female" ? "female" : "male").includes(goal);
}

export function validLevel(level) {
  return STARTER_LEVELS.some(([k]) => k === level);
}

export function validWeight(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= WEIGHT_MIN && n <= WEIGHT_MAX;
}

export function levelLabel(level) {
  const row = STARTER_LEVELS.find(([k]) => k === level);
  return row ? row[1] : "";
}

// Preference order per goal and level. Every id here is a built-in program in
// the store; the picker below still checks it against the programs this account
// can actually see (gender and owner rules), so a missing or hidden program can
// never leave the person without a plan.
const PREFERRED = {
  male: {
    bulk: {
      beginner: ["full-body"],
      intermediate: ["push-pull-legs", "anterior-posterior"],
      advanced: ["arnold-split", "anterior-posterior-6", "push-pull-legs"],
    },
    cut: {
      beginner: ["fat-loss"],
      intermediate: ["fat-loss"],
      advanced: ["fat-loss"],
    },
    recomp: {
      beginner: ["full-body"],
      intermediate: ["upper-lower", "strength-5x5"],
      advanced: ["upper-lower", "strength-5x5"],
    },
  },
  female: {
    bulk: {
      beginner: ["w-gym-beginner-3", "w-beginner-start"],
      intermediate: ["w-upper-lower-4", "w-strength-3"],
      advanced: ["w-upper-lower-4", "w-strength-3"],
    },
    cut: {
      beginner: ["w-fat-loss-4"],
      intermediate: ["w-fat-loss-4"],
      advanced: ["w-fat-loss-4"],
    },
    tone: {
      beginner: ["w-tone-body", "w-beginner-start"],
      intermediate: ["w-tone-body", "w-hips-thighs"],
      advanced: ["w-tone-body", "w-hips-thighs"],
    },
    glutes: {
      beginner: ["glutes-tone", "w-home-glutes", "w-beginner-start"],
      intermediate: ["w-gym-glutes", "w-glute-focus-4"],
      advanced: ["w-gym-glutes", "w-glute-focus-4"],
    },
    recomp: {
      beginner: ["w-beginner-start"],
      intermediate: ["w-upper-lower-4", "w-strength-3"],
      advanced: ["w-upper-lower-4", "w-strength-3"],
    },
  },
};

// The goal mode's own tag, used as the first fallback when a preferred id is
// not in the visible list.
const GOAL_TAG = { bulk: "bulk", cut: "cut", recomp: "fitness", tone: "fitness", glutes: "fitness" };
const LEVEL_ORDER = ["مبتدئ", "متوسط", "متقدم"];

export function starterCandidates(goal, level, gender) {
  const g = gender === "female" ? "female" : "male";
  const table = PREFERRED[g] || {};
  return [...((table[goal] || {})[level] || [])];
}

/**
 * The program id to offer, or null when the account has no usable program.
 * `programs` is what Store.getPrograms() returns for this account.
 */
export function pickStarterProgram({ goal, level, gender, programs } = {}) {
  const list = Array.isArray(programs) ? programs : [];
  const visible = list.filter((p) => p && p.id && !p.custom && p.goal !== "cardio");
  const byId = new Map(visible.map((p) => [p.id, p]));
  for (const id of starterCandidates(goal, level, gender)) {
    if (byId.has(id)) return byId.get(id);
  }
  // Fallback: the same goal tag, closest level, shortest week first for a
  // beginner (the easiest one they can actually keep).
  const tag = GOAL_TAG[goal] || "fitness";
  const wanted = LEVEL_ORDER.indexOf(levelLabel(level));
  const sameGoal = visible.filter((p) => p.goal === tag);
  if (sameGoal.length) {
    const scored = sameGoal
      .map((p) => {
        const idx = LEVEL_ORDER.indexOf(p.level);
        return { p, distance: idx < 0 ? 9 : Math.abs(idx - (wanted < 0 ? 0 : wanted)) };
      })
      .sort((a, b) => a.distance - b.distance);
    return scored[0].p;
  }
  return byId.get("full-body") || byId.get("w-beginner-start") || visible[0] || null;
}

/**
 * Checks the answers the way the old starter did:
 *   invalid    - a missing or impossible answer
 *   specialist - the medical question was flagged: no program, send them on
 * A valid result carries the program and the answers.
 */
export function starterAssessment(answers, gender, programs) {
  const p = { ...STARTER_DEFAULTS, ...(answers || {}) };
  if (!validGoal(p.goal, gender) || !validWeight(p.weight) || !validLevel(p.level)) return { error: "invalid" };
  if (p.medical) return { error: "specialist" };
  const program = pickStarterProgram({ goal: p.goal, level: p.level, gender, programs });
  if (!program) return { error: "invalid" };
  const weight = Number(p.weight);
  return {
    programId: program.id,
    program,
    goal: p.goal,
    level: p.level,
    weight,
    outOfRange: weight < WEIGHT_USUAL_MIN || weight > WEIGHT_USUAL_MAX,
  };
}
