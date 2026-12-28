import { Capacitor } from "@capacitor/core";

/* Daily workout reminder for the Android app. The browser Notification API does
   not exist inside the Android WebView, so the old reminder could never work
   there. This uses the native local-notifications plugin (a repeating daily
   alarm that survives the app being closed). */
const REMINDER_ID = 4101;

async function plugin() {
  const mod = await import("@capacitor/local-notifications");
  return { LN: mod.LocalNotifications }; // never return the plugin proxy from async (awaiting it hangs)
}

export const isNative = () => Capacitor.isNativePlatform();

/* Notification permission helpers for the first-open ask. Native uses the
   local-notifications plugin that APK 28 already ships (with the
   POST_NOTIFICATIONS permission), so no new APK is needed. Nothing is
   scheduled here: this only asks the system for permission. */
export async function getNotificationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      const { LN } = await plugin();
      const r = (await LN.checkPermissions()).display;
      return r === "granted" ? "granted" : r === "denied" ? "denied" : "prompt";
    }
    if (typeof Notification === "undefined") return "unsupported";
    return Notification.permission === "default" ? "prompt" : Notification.permission;
  } catch { return "unsupported"; }
}

export async function requestNotificationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      const { LN } = await plugin();
      const r = (await LN.requestPermissions()).display;
      return r === "granted" ? "granted" : "denied";
    }
    if (typeof Notification === "undefined") return "unsupported";
    const r = await Notification.requestPermission();
    return r === "granted" ? "granted" : "denied";
  } catch { return "unsupported"; }
}

export async function enableNativeReminder(time, lang = "ar", {requestPermission=true}={}) {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)))throw Error("invalid_reminder_time");
  const { LN } = await plugin();
  let perm = await LN.checkPermissions();
  if (perm.display !== "granted" && requestPermission) perm = await LN.requestPermissions();
  if (perm.display !== "granted") return false;
  const [hour, minute] = String(time || "19:00").split(":").map(Number);
  await LN.cancel({ notifications: [{ id: REMINDER_ID }] });
  await LN.schedule({
    notifications: [{
      id: REMINDER_ID,
      isExactNotification: false,
      title: lang === "en" ? "GYMAK — workout time 💪" : "GYMAK — وقت التمرين 💪",
      body: lang === "en" ? "Don't forget to log today's workout." : "متنساش تسجل تمرينك النهاردة.",
      schedule: { on: { hour, minute }, allowWhileIdle: true },
    }],
  });
  return true;
}

export async function disableNativeReminder() {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch (e) { /* plugin unavailable */ }
}

import { ALL_IDS, buildNotifications, missedNotification } from "./reminders";
import { INACTIVITY_ID, inactivityNotification } from "./inactivity";
import { FIRST_RUN_NUDGE_ID, firstRunNudge } from "../firstRunNudge";
import { WEEKLY_REPORT_ID, weeklyReportNotification } from "./weeklyReport";
import { WEEKLY_PHOTO_ID, weeklyPhotoNotification } from "../photos/photoReminder";

export async function applyExtraReminders(prefs,{requestPermission=true}={}) {
  const { LN } = await plugin();
  const list = buildNotifications(prefs);
  if (list.length) {
    let perm = await LN.checkPermissions();
    if (perm.display !== "granted" && requestPermission) perm = await LN.requestPermissions();
    if (perm.display !== "granted") return false;
  }
  await LN.cancel({ notifications: ALL_IDS.filter((i) => i !== 4120).map((id) => ({ id })) });
  if (list.length) await LN.schedule({ notifications: list });
  return true;
}

// Called when the app goes to the background / comes back.
export async function syncMissedReminder(prefs, trainedToday, appVisible) {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: 4120 }] });
    if (appVisible) return;
    const n = missedNotification(prefs, new Date(), trainedToday);
    if (!n) return;
    const perm = await LN.checkPermissions();
    if (perm.display === "granted") await LN.schedule({ notifications: [n] });
  } catch { /* plugin unavailable */ }
}

// One-off "three days off" notification, re-armed on every open and cancelled the
// moment a workout lands (the lifecycle reruns on every store change).
export async function syncInactivityReminder(trainedDates, { time = "19:00", lang = "ar", appVisible = false, enabled = true } = {}) {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: INACTIVITY_ID }] });
    // Per-feature switch. The master switch already cancels everything; this one
    // only silences this reminder, so the cancellation above still runs.
    if (!enabled) return false;
    if (appVisible) return false;
    const n = inactivityNotification({ trainedDates, time, lang });
    if (!n) return false;
    const perm = await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    await LN.schedule({ notifications: [{ id: n.id, isExactNotification: false, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } }] });
    return true;
  } catch { return false; }
}

// The day-two nudge after the first-run plan is set. One shot for tomorrow at
// the reminder hour, cancelled as soon as a workout lands or its moment passes.
export async function syncFirstRunNudge({ dueAt = null, lang = "ar", trainedToday = false, enabled = true } = {}) {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: FIRST_RUN_NUDGE_ID }] });
    if (!enabled) return false;
    const n = firstRunNudge({ dueAt, now: new Date(), lang, trainedToday });
    if (!n) return false;
    const perm = await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    await LN.schedule({ notifications: [{ id: n.id, isExactNotification: false, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } }] });
    return true;
  } catch { return false; }
}

// Friday evening report, one shot for the next Friday. The body carries this
// week's numbers, so it must never repeat on its own: a repeating copy would
// show last week's numbers a week later if the app was not opened. Every open
// and every change in the data re-arms it with fresh numbers.
export async function syncWeeklyReportReminder({ time = "20:00", lang = "ar", week = null, enabled = true } = {}) {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: WEEKLY_REPORT_ID }] });
    // Per-feature switch: cancelled above, not re-armed here.
    if (!enabled) return false;
    const n = weeklyReportNotification({ week, lang, time });
    const perm = await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    await LN.schedule({
      notifications: [{
        id: n.id,
        isExactNotification: false,
        title: n.title,
        body: n.body,
        schedule: { at: n.at, allowWhileIdle: true },
      }],
    });
    return true;
  } catch { return false; }
}

// One-shot "a week since your last photo" nudge, re-armed from the Photos page.
export async function syncPhotoReminder(photos, { time = "10:00", lang = "ar" } = {}) {
  try {
    const { LN } = await plugin();
    await LN.cancel({ notifications: [{ id: WEEKLY_PHOTO_ID }] });
    const n = weeklyPhotoNotification({ photos, time, lang });
    if (!n) return false;
    const perm = await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    await LN.schedule({ notifications: [{ id: n.id, isExactNotification: false, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } }] });
    return true;
  } catch { return false; }
}

export async function cancelAllAppReminders() {
  if (!isNative()) return;
  const {LN}=await plugin();
  await LN.cancel({notifications:[4101,INACTIVITY_ID,FIRST_RUN_NUDGE_ID,WEEKLY_REPORT_ID,WEEKLY_PHOTO_ID,...ALL_IDS,...Array.from({length:7},(_,i)=>4200+i)].map(id=>({id}))});
}
