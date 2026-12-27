import {normalizeSearchUsername} from './usernameSearch';
import { supabase } from "./supabaseClient";
import { withTimeout } from "./authLogic";
import { tx } from "./i18n/tx";

export const CHAT_TERMS_VERSION = "2026-11-23-tou-v1";
export const CHAT_MAX_LENGTH = 2000;
// Resolved per call: as a module-level constant these labels were fixed in Arabic
// when the bundle loaded, so an English account still read مدرب / دكتور تغذية.
export function chatRoleLabels() {
  return { support: tx("مطور التطبيق"), user: tx("مستخدم"), coach: tx("مدرب"), doctor: tx("دكتور تغذية") };
}
export const CHAT_PRIVACY = tx("الرسائل خاصة بالطرفين داخل التطبيق، ومحمية بـ HTTPS أثناء النقل. مش تشفير من الطرف للطرف (E2EE): مسؤول قاعدة البيانات يقدر تقنيًا يقرأ الرسائل المخزنة. صاحب التطبيق مش بيشوف محادثات غيره من لوحة الإدارة، والاستثناء الوحيد إنه يراجع المحتوى اللي مستخدم بلّغ عنه بالظبط عشان ياخد إجراء.");
export const CHAT_HEALTH_NOTE = tx("إرشادات عامة، مش للطوارئ ولا بديل عن الكشف الطبي. مفيش ضمان لرد فوري. صفة دكتور أو مدرب بيحددها صاحب التطبيق، ومش توثيق لشهادة أو ترخيص. متبعتش مستندات طبية أو معلومات شخصية مش ضرورية.");

export function newChatNonce(cryptoApi = globalThis.crypto) {
  if (cryptoApi.randomUUID) return cryptoApi.randomUUID();
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
export function validateChatMessage(value) {
  const body = String(value ?? "").trim();
  if (!body) return { ok: false, error: tx("اكتب رسالة الأول.") };
  if (Array.from(body).length > CHAT_MAX_LENGTH) return { ok: false, error: tx("الرسالة طويلة. الحد الأقصى 2000 حرف.") };
  return { ok: true, body };
}

// Deliberately HTTPS only, no HTML, Markdown, embeds, previews or URL-fetching.
export function safeChatUrl(value) {
  if (typeof value !== "string" || !/^https:\/\//i.test(value) || /[\u0000-\u0020\u007f-\u009f\\\u202a-\u202e\u2066-\u2069]/u.test(value)) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || !u.hostname || u.username || u.password || (u.port && u.port !== "443")) return null;
    return { href: u.href, host: u.hostname };
  } catch { return null; }
}
export function splitChatLinks(body) {
  const text = String(body ?? "");
  const out = []; let start = 0;
  const pattern = /https:\/\/[^\s<>"'\u0000-\u001f]+/giu;
  for (const match of text.matchAll(pattern)) {
    if (match.index > start) out.push({ text: text.slice(start, match.index) });
    const raw = match[0];
    // Sentence punctuation is text, not part of the clickable destination.
    const token = raw.replace(/[.,،؛!?؟)\]}]+$/u, "");
    const link = safeChatUrl(token);
    out.push(link ? { text: token, ...link } : { text: token });
    if (raw.length > token.length) out.push({ text: raw.slice(token.length) });
    start = match.index + raw.length;
  }
  if (start < text.length) out.push({ text: text.slice(start) });
  return out.length ? out : [{ text }];
}

export function chatError(error) {
  const s = String(error?.message || error || "");
  if (/message_edit_conflict/.test(s)) return tx("الرسالة اتعدّلت من جهاز تاني. حدّث المحادثة وراجع النص قبل ما تحاول تاني.");
  if (/chat_rate_limited/.test(s)) return tx("بعتّ رسايل كتير. استنى شوية وجرب تاني.");
  if (/chat_blocked/.test(s)) return tx("المحادثة متوقفة بسبب حظر بين الطرفين.");
  if (/chat_read_only/.test(s)) return tx("المحادثة للقراءة بس، لأن المتابعة أو الصفة اتغيّرت.");
  if (/consent_required|terms_version_mismatch/.test(s)) return tx("راجع تنبيه الخصوصية ووافق عليه الأول.");
  if (/owner_only/.test(s)) return tx("تعديل الأدوار متاح لحساب المالك بس.");
  if (/coach_email_required/.test(s)) return tx("الحساب ده ملوش بريد مسجل. دور المدرب محتاج بريد، لكن ممكن تعيينه دكتور أو مستخدم.");
  if (/account_not_found/.test(s)) return tx("مفيش حساب بالإيميل ده. لازم يسجل في التطبيق الأول.");
  if (/idempotency_conflict/.test(s)) return tx("الرسالة لسه قيد المراجعة. حدّث المحادثة قبل ما تحاول تاني.");
  if (/invalid_reply_target/.test(s)) return tx("الرسالة اللي بترد عليها مش في المحادثة دي. حدّث المحادثة وجرب تاني.");
  if (/invalid_mute/.test(s)) return tx("تغيير الكتم متمش. جرّب تاني.");
  if (/invalid_hide_target|invalid_hide/.test(s)) return tx("الرسالة مش في المحادثة دي. حدّث المحادثة وجرب تاني.");
  if (/invalid_delete_thread/.test(s)) return tx("المحادثة مش متاحة. حدّث القايمة وجرب تاني.");
  if (/invalid_reaction_target/.test(s)) return tx("الرسالة مش في المحادثة دي. حدّث المحادثة وجرب تاني.");
  if (/invalid_reaction/.test(s)) return tx("الرد ده مش متاح. جرّب رمز تاني.");
  if (/chat_not_allowed|not_authenticated|not_allowed/.test(s) || error?.code === "42501") return tx("المحادثة دي مش متاحة لحسابك. راجع تسجيل الدخول والمتابعة.");
  if (/PGRST202|PGRST205|42883|42P01/.test(`${error?.code} ${s}`) || /Could not find.*(?:chat_|function)/i.test(s)) return tx("الرسائل لسه مش مفعلة على السيرفر. جرّب بعد التفعيل.");
  return tx("معرفناش نكمل الطلب. راجع النت وجرب تاني. الرسائل غير المرسلة مش محفوظة بعد قفل الصفحة.");
}
// One column list for every message read, so a quote never goes missing.
const CHAT_MESSAGE_FIELDS = "id,seq,conversation_id,author_id,body,created_at,edited_at,revision,photo_id,reply_to";

function clientOrThrow(client) {
  if (!client) throw new Error("chat_not_configured");
  return client;
}
async function rpc(name, args, client = supabase) {
  const { data, error } = await withTimeout(clientOrThrow(client).rpc(name, args), 15000);
  if (error) throw error;
  return data;
}
export const chatBootstrap = (client) => rpc("chat_bootstrap_v2", undefined, client);
export const acceptChatTerms = (client) => rpc("chat_accept_terms_v2", { p_version: CHAT_TERMS_VERSION }, client);
export const fetchChatContacts = (cursor = null, client) => rpc("chat_contacts_v3", cursor ? { p_after_kind: cursor.kind, p_after_id: cursor.user_id } : {}, client);
// chat_inbox_v4 adds peer_role, the other person's role, so a row never
// describes the reader with the conversation's kind. v3 is still the answer
// when the migration is not live yet, so the web build can ship first.
async function inboxRpc(args, client) {
  // v7 leaves out a thread this account deleted, v6 adds the request state, v5 my read
  // position, v4 the peer role, v3 is what an older server has. Each step down only
  // happens when the newer function is not there.
  let lastError;
  for (const name of ["chat_inbox_v7", "chat_inbox_v6", "chat_inbox_v5", "chat_inbox_v4", "chat_inbox_v3"]) {
    try { return await rpc(name, args, client); }
    catch (error) {
      lastError = error;
      const s = `${error?.code ?? ""} ${error?.message ?? ""}`;
      if (!/PGRST202|42883|42P01|Could not find/i.test(s)) throw error;
    }
  }
  throw lastError;
}
export const fetchChatInbox = (cursor = null, client, search = "") => inboxRpc({p_search:normalizeSearchUsername(search),...(cursor ? { p_before_at: cursor.last_message_at, p_before_id: cursor.id } : {})}, client);
export const fetchChatThread = async (id, client) => (await inboxRpc({ p_only: id }, client))?.[0] || null;
// One place for the role line under a name: the peer's role when the server
// sends one, the conversation kind only as the fallback for an older server.
export function chatRoleLabel(row, isEn = () => false) {
  const role = row?.peer_role || row?.kind;
  if (role === "support") return isEn() ? "App developer" : tx("مطور التطبيق");
  if (role === "direct") return isEn() ? "Member" : tx("عضو");
  return chatRoleLabels()[role] ?? "";
}
// Accepting or declining a message request is the recipient's call only.
export const answerChatRequest = (conversationId, accept, client) => rpc("chat_request_answer_v1", { p_conversation: conversationId, p_accept: !!accept }, client);
export const startChat = (professionalId, kind, client) => rpc("chat_start_v2", { p_professional_id: professionalId, p_kind: kind }, client);
export const markChatRead = (id, seq, client) => rpc("chat_mark_read", { p_conversation_id: id, p_through_seq: seq }, client);
// Presence and stars (migration 0089). Presence is written at most once a
// minute by the server itself, so the app can call this on a slow timer.
export const touchChatPresence = (client) => rpc("chat_touch_presence", {}, client);
export const fetchPeerPresence = (id, client) => rpc("chat_peer_presence", { p_thread: id }, client);
export const setChatLastSeenVisible = (visible, client) => rpc("chat_set_last_seen_visible", { p_visible: !!visible }, client);
export const starChatMessage = (messageId, star, client) => rpc("chat_star_message", { p_message: messageId, p_star: !!star }, client);
export const fetchStarredMessages = (limit = 50, client) => rpc("chat_starred_messages", { p_limit: limit }, client);
export const fetchOwnerStats = (client) => rpc("chat_owner_stats", {}, client);
export const fetchOwnerUsers = (search = "", role = "all", cursor = null, client) => rpc("chat_users", { p_search: search, p_role: role, ...(cursor ? { p_before_at: cursor.created_at, p_before_id: cursor.user_id } : {}) }, client);
export const fetchLegacyCoaches = (after = null, client) => rpc("chat_legacy_coaches", { p_after_email: after }, client);
export const setOwnerUserRole = (id, role, client) => rpc("chat_set_user_role", { p_user_id: id, p_role: role }, client);
export const setChatRole = (email, role, client) => rpc("chat_set_role", { p_email: String(email || "").trim().toLowerCase(), p_role: role }, client);
// Reply-quote rides on chat_send_v3: same send, plus an optional pointer to a
// message of the same thread. chat_send_v2 keeps its three-argument shape for
// older APKs, so a reply and a plain send are the same call here.
export async function sendChatMessage(id, body, clientId, client, replyTo = null) {
  const v = validateChatMessage(body);
  if (!v.ok) throw new Error(v.error);
  const rows = await rpc("chat_send_v3", { p_conversation_id: id, p_body: v.body, p_client_id: clientId, p_reply_to: replyTo || null }, client);
  if (!rows?.[0]) throw new Error("missing_message");
  return rows[0];
}
export async function setChatMute(id, muted, client) {
  return rpc("chat_mute_set_v1", { p_conversation: id, p_muted: !!muted }, client);
}
export async function fetchChatMuteList(client) {
  return (await rpc("chat_mute_list_v1", {}, client)) || [];
}
// Delete for both sides: the author removes their own message and the row leaves
// the server for every client, so the client also writes a cache tombstone.
export const deleteChatForAll = (conversationId, messageId, client) => rpc("chat_delete_for_all_v1", { p_conversation: conversationId, p_message: messageId }, client);
// Search across every conversation the caller is in, newest first.
export const searchMyMessages = (query, beforeSeq = null, client) => rpc("chat_search_mine_v1", { p_query: String(query || "").trim(), p_before_seq: beforeSeq }, client);
// Delete for me: the thread leaves my inbox only. No message is deleted for
// either side, and the next new message brings it back on its own.
export async function deleteChatThread(id, client) {
  return rpc("chat_thread_delete_v1", { p_conversation: id }, client);
}
export async function hideChatMessage(id, messageId, hide, client) {
  return rpc("chat_hide_message_v1", { p_conversation: id, p_message: messageId, p_hide: !!hide }, client);
}
export async function fetchChatHiddenIds(id, client) {
  return (await rpc("chat_hide_list_v1", { p_conversation: id }, client)) || [];
}
// A reaction is not a message: it never inserts a row in chat_messages and
// never changes what the author wrote.
export const CHAT_REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🙏"];
export async function reactToChatMessage(id, messageId, emoji, client) {
  if (emoji && !CHAT_REACTIONS.includes(emoji)) throw new Error("invalid_reaction");
  return (await rpc("chat_react_v1", { p_conversation: id, p_message: messageId, p_emoji: emoji || "" }, client)) || [];
}
export async function fetchChatReactions(id, client) {
  const rows = (await rpc("chat_reactions_list_v1", { p_conversation: id }, client)) || [];
  const map = {};
  for (const row of rows) if (row?.message_id) map[row.message_id] = row.chips || [];
  return map;
}
export async function editChatMessage(id, message, body, client) {
  const v = validateChatMessage(body);
  if (!v.ok) throw new Error(v.error);
  const rows = await rpc("chat_edit_message", { p_conversation_id: id, p_message_id: message.id, p_body: v.body, p_expected_revision: message.revision || 0 }, client);
  if (!rows?.[0]) throw new Error("missing_message");
  return rows[0];
}
export async function refreshChatMessages(id, ids, client = supabase) {
  const rows = [];
  for (let offset = 0; offset < ids.length; offset += 50) {
    const { data, error } = await withTimeout(clientOrThrow(client).from("chat_messages").select(CHAT_MESSAGE_FIELDS).eq("conversation_id", id).in("id", ids.slice(offset, offset + 50)), 15000);
    if (error) throw error;
    rows.push(...(data || []));
  }
  return rows;
}
export async function fetchChatMessages(id, before = null, client = supabase) {
  let q = clientOrThrow(client).from("chat_messages").select(CHAT_MESSAGE_FIELDS)
    .eq("conversation_id", id).order("seq", { ascending: false }).limit(50);
  if (before != null) q = q.lt("seq", before);
  const { data, error } = await withTimeout(q, 15000);
  if (error) throw error;
  return (data || []).reverse();
}
export function mergeChatMessages(a, b) {
  const byId = new Map();
  for (const m of [...a, ...b]) {
    const previous = byId.get(m.id);
    if (!previous || (m.revision || 0) >= (previous.revision || 0)) byId.set(m.id, m);
  }
  return [...byId.values()].sort((x, y) => Number(x.seq) - Number(y.seq));
}
export function subscribeChat(id, onChange, client = supabase) {
  if (!client) return () => {};
  // Realtime is a refresh signal only. Fetch again through authenticated RLS.
  let c = client.channel(`private-chat-${id || "inbox"}-${newChatNonce()}`);
  if (id) c = c.on("postgres_changes", {event:"UPDATE",schema:"public",table:"chat_conversations",filter:`id=eq.${id}`},()=>onChange()).on("postgres_changes", { event: "*", schema: "public", table: "chat_messages", filter: `conversation_id=eq.${id}` }, () => onChange());
  else c = c.on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_conversations" }, () => onChange());
  c.subscribe();
  return () => { client.removeChannel(c); };
}
