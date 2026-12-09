// Home-screen widget.
//
// The widget shows two short lines and the time they were written. It is not
// live and must never look live: the app pushes a payload whenever the numbers
// change, and the widget prints "آخر تحديث" with the time of that push. Nothing
// here is uploaded; the payload goes to SharedPreferences on the device.

import Store from "../store/gymakStore";

const THROTTLE_MS = 60 * 1000;

/** The two lines the widget shows, built from plain numbers so it can be tested. */
export function widgetPayload({ kcal, workoutLabel, now } = {}) {
  const eaten = Number.isFinite(kcal) && kcal > 0 ? Math.round(kcal) : 0;
  const primary = eaten > 0
    ? `سجلت ${eaten} كالوري النهاردة`
    : "لسه مسجلتش أكل النهاردة";
  const secondary = workoutLabel && String(workoutLabel).trim()
    ? String(workoutLabel).trim()
    : "لسه مفيش تمرين النهاردة";
  return { primary, secondary, updatedAt: typeof now === "number" ? now : Date.now() };
}

function todayKcal() {
  try {
    const today = Store.getTodayFoodLog ? Store.getTodayFoodLog() : null;
    if (!today) return 0;
    const total = Number(today.totalKcal);
    if (Number.isFinite(total)) return total;
    const items = Array.isArray(today.items) ? today.items : [];
    return items.reduce((sum, it) => sum + (Number(it && (it.kcal || it.calories)) || 0), 0);
  } catch (e) {
    return 0;
  }
}

function lastWorkoutLabel() {
  try {
    const days = Store.getWorkoutDays ? Store.getWorkoutDays() : [];
    const last = (days || [])[days.length - 1];
    if (!last) return "";
    const raw = typeof last === "string" ? last : last.date || last.day || last.finishedAt || last.startedAt || "";
    const day = String(raw).slice(0, 10);
    if (!day) return "آخر تمرين متسجل";
    const today = new Date().toISOString().slice(0, 10);
    return day === today ? "تمرين النهاردة متسجل" : `آخر تمرين ${day}`;
  } catch (e) {
    return "";
  }
}

async function defaultLoadPlugin() {
  const core = await import("@capacitor/core");
  const Capacitor = core && core.Capacitor;
  if (!Capacitor || !Capacitor.isNativePlatform || !Capacitor.isNativePlatform()) return null;
  return (Capacitor.Plugins && Capacitor.Plugins.GymakWidget) || null;
}

/** Push the current numbers to the widget. Best effort; never throws. */
export async function pushWidget(plugin, payload) {
  if (!plugin || typeof plugin.update !== "function") return false;
  try {
    await plugin.update(payload);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Keep the widget in step with the app: once on start, then at most once a
 * minute when the store changes. Returns an unsubscribe function.
 */
export function installHomeWidget({ loadPlugin = defaultLoadPlugin, throttleMs = THROTTLE_MS, readKcal = todayKcal, readWorkout = lastWorkoutLabel } = {}) {
  let stopped = false;
  let lastPush = 0;
  let unsubscribe = null;

  const run = async () => {
    if (stopped) return;
    const now = Date.now();
    if (now - lastPush < throttleMs) return;
    lastPush = now;
    let plugin = null;
    try {
      plugin = await loadPlugin();
    } catch (e) {
      return;
    }
    await pushWidget(plugin, widgetPayload({ kcal: readKcal(), workoutLabel: readWorkout(), now }));
  };

  run();

  try {
    if (Store && typeof Store.onChange === "function") {
      const off = Store.onChange(() => { run(); });
      if (typeof off === "function") unsubscribe = off;
    }
  } catch (e) {
    /* no store subscription: the start-up push still happens */
  }

  return () => {
    stopped = true;
    try { if (unsubscribe) unsubscribe(); } catch (e) { /* already gone */ }
    unsubscribe = null;
  };
}
