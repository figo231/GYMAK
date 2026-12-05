import { GOAL_MODES, kcalPerKg, modeFor, applyCalorieFloor } from "./goalModes";

// Quick macro estimate: weight + goal in, calories and the three macros out.
// It reads the same goal table the store uses for the daily target, so the numbers
// on this sheet and the target on the food page are never two different answers.
export const CALC_GOALS = [
  { key: "maintain", label: "ثبات الوزن", kcal: 0, protein: 1.8 },
  ...Object.entries(GOAL_MODES).map(([key, v]) => ({ key, ...v })),
];

// Fat gets 25% of the calories (inside the 20 to 35% range the Institute of Medicine uses for adults,
// https://www.nationalacademies.org/news/report-offers-new-eating-and-physical-activity-targets-to-reduce-chronic-disease-risk ; the 0.6 g/kg minimum is a practical default); carbs take what is left.
export function quickMacros({ weight, goal = "maintain", gender } = {}) {
  const w = Number(weight);
  if (!Number.isFinite(w) || w < 25 || w > 250) return { error: "weight" };
  const mode = goal === "maintain" ? { kcal: 0, protein: 1.8 } : modeFor(goal, gender);
  if (!mode) return { error: "goal" };
  const maintenance = Math.round(w * kcalPerKg(gender));
  const kcal = applyCalorieFloor(maintenance + mode.kcal, gender);
  const protein = Math.round(w * mode.protein);
  const fat = Math.max(Math.round(w * 0.6), Math.round((kcal * 0.25) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, maintenance, perKg: mode.protein };
}
