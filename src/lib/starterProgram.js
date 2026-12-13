// A starting program from two answers: weight and daily activity.
//
// The split comes from the activity answer, because that is the only thing here
// that says how many days a week this person can realistically hold, and the
// ready-made programs it maps to are already the app's evidence-reviewed ones
// (frequency and weekly volume: schoenfeld-2016-frequency and
// schoenfeld-2017-volume in the Science Library, plus each program's own note).
// Weight is asked because the person expects to give it and it is checked for a
// plausible range, but bodyweight alone is not evidence for picking a split, so
// it does not choose the program. Both answers stay on the device.
export const STARTER_DEFAULTS = { weight: "", activity: "", medical: false, ack: false };

export const STARTER_ACTIVITIES = [
  ["low", "قعدة أغلب اليوم"],
  ["light", "حركة خفيفة"],
  ["moderate", "نشاط متوسط"],
  ["high", "نشاط عالي"],
];

// Built-in program ids that exist in PROGRAM_TEMPLATES.
const PLANS_MALE = { low: "full-body", light: "full-body", moderate: "upper-lower", high: "push-pull-legs" };
const PLANS_FEMALE = { low: "w-beginner-start", light: "w-beginner-start", moderate: "w-tone-body", high: "w-upper-lower-4" };

export const WEIGHT_MIN = 25;
export const WEIGHT_MAX = 250;
// Outside this band we say so and point at a specialist, without blocking.
const WEIGHT_USUAL_MIN = 45;
const WEIGHT_USUAL_MAX = 150;

export function validWeight(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= WEIGHT_MIN && n <= WEIGHT_MAX;
}

export function validActivity(v) {
  return STARTER_ACTIVITIES.some(([k]) => k === v);
}

export function starterProgramId(activity, gender) {
  const table = gender === "female" ? PLANS_FEMALE : PLANS_MALE;
  return table[activity] || null;
}

/**
 * Checks the answers the same way the diet wizard checks its own:
 *   invalid    - a missing or impossible answer
 *   specialist - the medical question was flagged: no program, send them on
 *   ack        - valid, but the note has not been acknowledged yet
 * A valid result carries the program id and the two answers.
 */
export function starterAssessment(answers, gender) {
  const p = { ...STARTER_DEFAULTS, ...(answers || {}) };
  if (!validWeight(p.weight) || !validActivity(p.activity)) return { error: "invalid" };
  if (p.medical) return { error: "specialist" };
  const programId = starterProgramId(p.activity, gender);
  if (!programId) return { error: "invalid" };
  const weight = Number(p.weight);
  const out = {
    programId,
    weight,
    activity: p.activity,
    outOfRange: weight < WEIGHT_USUAL_MIN || weight > WEIGHT_USUAL_MAX,
  };
  if (!p.ack) return { ...out, error: "ack" };
  return out;
}
