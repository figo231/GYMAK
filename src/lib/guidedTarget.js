// One calorie target. When the signed-in user has saved a diet-wizard plan on this device, the wizard's
// own target (Mifflin-St Jeor with age, height and activity, see guidedDiet.js) is THE daily target, so the
// Food page, Dashboard, streaks and the plan can never show two different numbers. Without a saved plan
// nothing changes: the weight-and-gender estimate in goalModes.js stays as it was.
let owner = null;
export function setActiveOwner(id) { owner = id || null; }
export function getActiveOwner() { return owner; }
export function guidedTargetFor(id, storage = typeof localStorage !== "undefined" ? localStorage : null) {
  if (!id || !storage) return null;
  try {
    const raw = storage.getItem("gymak_meal_planner_v1:" + id);
    if (!raw) return null;
    const x = JSON.parse(raw);
    const t = Number(x && x.target);
    return x && x.guided && Number.isFinite(t) && t >= 1200 && t <= 3500 ? Math.round(t) : null;
  } catch { return null; }
}
