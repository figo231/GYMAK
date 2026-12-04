import { supabase } from "./supabaseClient";

/* Owner numbers: who is still using the app and who has drifted away.
   Read-only. "Sign of life" = an active push device seen in the last 30 days
   (push_tokens.last_seen, re-registered every time the app opens) or a profile
   row touched in the last 30 days. Both are server timestamps the owner may read. */
export const CHURN_DAYS = 30;
export const NEW_DAYS = 7;

const DAY = 86400000;
const dayDiff = (from, now) => Math.floor((now.getTime() - new Date(from).getTime()) / DAY);

export function bucketUsers({ profiles = [], pushUsers = [], now = new Date() } = {}) {
  const devices = new Map((pushUsers || []).map((u) => [u.user_id, Number(u.devices) || 0]));
  const rows = (profiles || []).filter((p) => p && p.id).map((p) => {
    const signedDays = p.member_since ? dayDiff(p.member_since, now) : null;
    const quietDays = p.updated_at ? dayDiff(p.updated_at, now) : null;
    const recentDevices = devices.get(p.id) || 0;
    const alive = recentDevices > 0 || (quietDays != null && quietDays < CHURN_DAYS);
    return {
      id: p.id,
      name: p.name || "",
      username: p.username || "",
      gender: p.gender || "",
      memberSince: p.member_since || "",
      lastSeen: p.updated_at || "",
      quietDays,
      recentDevices,
      isNew: signedDays != null && signedDays >= 0 && signedDays < NEW_DAYS,
      state: alive ? "active" : "away",
    };
  });
  const counts = {
    total: rows.length,
    active: rows.filter((r) => r.state === "active").length,
    away: rows.filter((r) => r.state === "away").length,
    new7: rows.filter((r) => r.isNew).length,
  };
  return { rows, counts };
}

const cell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Excel-friendly CSV: BOM so Arabic shows up, CRLF rows, quoted where needed.
export function toCsv(rows, headers) {
  const head = headers.map((h) => cell(h.label)).join(",");
  const body = rows.map((r) => headers.map((h) => cell(h.value(r))).join(",")).join("\r\n");
  return "\uFEFF" + head + "\r\n" + body + (rows.length ? "\r\n" : "");
}

export const CSV_HEADERS = [
  { label: "الاسم", value: (r) => r.name },
  { label: "اسم المستخدم", value: (r) => (r.username ? "@" + r.username : "") },
  { label: "الجنس", value: (r) => (r.gender === "female" ? "أنثى" : r.gender === "male" ? "ذكر" : "") },
  { label: "تاريخ التسجيل", value: (r) => r.memberSince },
  { label: "آخر ظهور", value: (r) => (r.lastSeen ? String(r.lastSeen).slice(0, 10) : "") },
  { label: "الحالة", value: (r) => (r.state === "active" ? "نشط" : "ساب التطبيق") },
  { label: "أجهزة ظهرت آخر 30 يوم", value: (r) => r.recentDevices },
];

export function csvFileName(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `gymak-users-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.csv`;
}

export async function fetchOwnerDashboard(client = supabase) {
  if (!client) throw new Error("offline");
  const profiles = [];
  for (let from = 0; from < 5000; from += 1000) {
    const { data, error } = await client.from("profiles").select("id,name,username,gender,member_since,xp,level,updated_at").range(from, from + 999);
    if (error) throw error;
    profiles.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const pushUsers = [];
  let after = null;
  for (let page = 0; page < 50; page += 1) {
    const { data, error } = await client.rpc("owner_push_users", { p_query: "", p_after: after });
    if (error) break; // the churn view still works from profiles alone
    pushUsers.push(...((data && data.users) || []));
    if (!data || !data.has_more) break;
    after = pushUsers[pushUsers.length - 1]?.user_id || null;
    if (!after) break;
  }
  return bucketUsers({ profiles, pushUsers });
}
