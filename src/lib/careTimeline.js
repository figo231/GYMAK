// Care events as cards inside the thread.
//
// The coach's training-plan version, the doctor's nutrition plan and an
// appointment request already live on the server for both participants. The
// hidden panels still own editing them; this module only turns those same rows
// into timeline cards, so the other side sees that something arrived without
// opening a panel. Nothing new is stored and no message is invented: an older
// app simply does not show the cards.
import { supabase } from "./supabaseClient";
import { withTimeout } from "./authLogic";
import { tx, txf } from "./i18n/tx";

async function call(name, args) {
  if (!supabase) throw new Error("chat_not_configured");
  const { data, error } = await withTimeout(supabase.rpc(name, args), 12000);
  if (error) throw error;
  return data;
}

const when = (value) => {
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
};

export function trainingEvents(data) {
  const versions = Array.isArray(data?.versions) ? data.versions : [];
  return versions.map((v) => ({
    id: `training-${v.id}`,
    at: v.created_at,
    type: "training",
    title: v?.snapshot?.name || txf("خطة تمرين {0}", [v.version]),
    version: v.version,
    detail: "",
    note: v.change_note || "",
  }));
}

export function planEvents(data) {
  const versions = Array.isArray(data?.versions) ? data.versions : [];
  return versions.map((v) => ({
    id: `plan-${v.id}`,
    at: v.created_at,
    type: "plan",
    title: v.title || txf("خطة تغذية {0}", [v.version]),
    version: v.version,
    detail: "",
    note: v.change_note || "",
  }));
}

export function appointmentEvents(data) {
  const rows = Array.isArray(data?.appointments) ? data.appointments : [];
  // The card's title is the appointment itself (day and time, formatted where
  // the card renders); the status is a separate short word, so the label, the
  // title and the status never repeat each other.
  const labels = { pending: tx("مستني قبول المختص"), accepted: tx("مؤكد"), declined: tx("مرفوض"), canceled: tx("ملغي") };
  return rows.map((a) => ({
    id: `appointment-${a.id}`,
    at: a.created_at,
    type: "appointment",
    status: a.status,
    statusLabel: labels[a.status] || labels.pending,
    detail: a.starts_at || "",
    note: a.note || "",
    minutes: a.minutes,
  }));
}

/** Every card this thread kind can show, oldest first. A missing panel never throws. */
export async function fetchCareTimeline(threadId, kind) {
  if (!threadId || !["coach", "doctor"].includes(kind)) return [];
  const jobs = [];
  if (kind === "coach") jobs.push(call("care_training_list", { p_thread: threadId }).then(trainingEvents).catch(() => []));
  if (kind === "doctor") jobs.push(call("care_plan_list", { p_thread: threadId }).then(planEvents).catch(() => []));
  jobs.push(call("care_appointments_list", { p_thread: threadId }).then(appointmentEvents).catch(() => []));
  const all = (await Promise.all(jobs)).flat().filter((e) => e && e.at);
  return all.sort((a, b) => when(a.at) - when(b.at));
}

/** Messages and cards in one list, ordered by time; a message wins a tie. */
export function mergeThreadItems(messages, events) {
  const ms = messages || [];
  const ev = (events || []).slice().sort((a, b) => when(a.at) - when(b.at));
  const items = [];
  let i = 0;
  let j = 0;
  while (i < ms.length && j < ev.length) {
    if (when(ms[i].created_at) <= when(ev[j].at)) items.push({ kind: "message", message: ms[i++] });
    else items.push({ kind: "care", event: ev[j++] });
  }
  while (i < ms.length) items.push({ kind: "message", message: ms[i++] });
  while (j < ev.length) items.push({ kind: "care", event: ev[j++] });
  return items;
}

/** Where a card sends the reader: the panel that already owns that record. */
export function careCardPanel(type) {
  if (type === "training") return "history";
  if (type === "plan") return "plan";
  return "appointments";
}
