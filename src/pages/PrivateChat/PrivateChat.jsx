import { appLocale } from "../../lib/i18n/locale";
import {subscribeIdentity} from "../../lib/chatLiveIdentity";
import PhotoReportDialog from "../../components/PhotoReportDialog";
import ChatPhoto from "../../components/ChatPhoto";
import ChatVoice,{VoiceRecorderBar} from "../../components/ChatVoice";
import {startVoiceNote,finishVoiceNote,cancelVoiceNote,sendVoice,voiceSendError,voiceSupported} from "../../lib/chatVoice";
import {prepareChatPhoto,sendPhoto,photoSendError} from "../../lib/chatPhotos";
import UsernameSearch from "../../components/UsernameSearch";
import ChatAvatar from "../../components/ChatAvatar";
import MessageTicks from "../../components/MessageTicks";
import {acknowledgeChat,receiptStatus} from "../../lib/chatIdentity";
import "../Profile/chatProfile.css";
import VerifiedBadge from "../../components/VerifiedBadge";
import { isDeveloperContentUser } from "../../lib/developerContent";
import RoleRequestPanel from "../../components/RoleRequestPanel";
import LineIcon from "../../components/LineIcon";
import {isEn} from "../../lib/i18n/lang";
import "./inbox25.css";
import {REVIEW_BACKEND_GATED,reviewBackendMessage} from "../../lib/reviewBuild";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { DetailTopBar } from "../../components/layout/DetailShell";
import { useAuth } from "../../hooks/useAuth";
import { CHAT_HEALTH_NOTE, CHAT_MAX_LENGTH, CHAT_PRIVACY, CHAT_ROLE_LABELS, chatRoleLabel, answerChatRequest, acceptChatTerms, chatBootstrap, chatError, fetchChatContacts, fetchChatInbox, fetchChatMessages, fetchChatThread, markChatRead, mergeChatMessages, newChatNonce, safeChatUrl, sendChatMessage, editChatMessage, refreshChatMessages, splitChatLinks, startChat, subscribeChat, validateChatMessage, setChatMute, fetchChatMuteList, touchChatPresence, fetchPeerPresence, starChatMessage, fetchStarredMessages, hideChatMessage, deleteChatForAll, deleteChatThread, searchMyMessages, fetchChatHiddenIds, CHAT_REACTIONS, reactToChatMessage, fetchChatReactions } from "../../lib/privateChat";
import { TERMS_URL, blockChatUser, fetchMyChatBlocks, reportContent, unblockChatUser } from "../../lib/moderation";
import ChatSearchPins, { chatToolsRpc } from "./ChatSearchPins";
import TrainingHistory from "./TrainingHistory";
import AppointmentsPanel from "./AppointmentsPanel";
import CarePlanPanel from "./CarePlanPanel";
import ReportDialog from "../../components/ReportDialog";
import "./privateChat.css";
import { tx, txf } from "../../lib/i18n/tx";
import { answerProfessionalRequest, listProfessionalRequests, pendingIncomingRequests, professionalError } from "../../lib/professionals";
import { readChatDraft, saveChatDraft, clearChatDraft, listChatDrafts } from "../../lib/chatDrafts";
import { getNotificationPermission } from "../../lib/push/nativeReminder";
import { readThreadCache, saveThreadCache, markDeletedForAll } from "../../lib/chatCache";
import { fetchCareTimeline, mergeThreadItems, careCardPanel } from "../../lib/careTimeline";
import { groupThreadItems, threadWindow, newMessagesIndex } from "../../lib/chatGroups";
import { scheduleChatUnread } from "../../lib/chatUnread";
import { listArchived, setArchived as saveArchived } from "../../lib/chatArchive";
import { subscribeTyping } from "../../lib/chatTyping";

function stamp(value) {
  try { return new Date(value).toLocaleString(appLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return ""; }
}
function ErrorBox({ text }) { return text ? <p className="pc-error" role="alert">{text}</p> : null; }
function PrivacyNote() { return <details className="pc-privacy"><summary>{tx("خصوصية الرسائل وحدود الخدمة")}</summary><p>{CHAT_PRIVACY}</p><p>{tx("التعديل هيظهر للطرفين بعلامة معدّلة. أي بلاغ اتبعت قبل التعديل بيحتفظ بالنص وقت البلاغ.")}</p><p>{CHAT_HEALTH_NOTE}</p><p>{tx("خطط التغذية ونسخ التمرين والمواعيد واختيار نسخة الخطة بتتحفظ على السيرفر لطرفي المحادثة. بتشوف مراجعة قبل كل مشاركة أو طلب أو قبول. حذف ملخص محلي مش بيسحب رسالة اتبعتت. إيقاف المتابعة مش بيمسح السجل القديم، وحذف حساب أحد الطرفين بيحذف بيانات المحادثة من الخدمة، مش النسخ اللي احتفظ بيها الطرف التاني.")}</p><p>{tx("الصور بتتبعت بموافقة منفصلة. نسخة السيرفر مؤقتة لحد تأكيد حفظ الطرف التاني على جهازه أو 7 أيام. النسخ المحلية مش بتتنقل تلقائي لجهاز تاني، وممكن تضيع مع مسح البيانات أو إعادة التثبيت. بلاغ الصورة مش بيرفقها إلا باختيارك، والنسخة المرفقة بتفضل للمراجعة لحد 30 يوم. مفيش اتصال فيديو داخل التطبيق.")}</p></details>; }

const CONSENT_DETAILS = [
  CHAT_PRIVACY,
  tx("التعديل هيظهر للطرفين بعلامة معدّلة. أي بلاغ اتبعت قبل التعديل بيحتفظ بالنص وقت البلاغ."),
  CHAT_HEALTH_NOTE,
  tx("خطط التغذية ونسخ التمرين والمواعيد واختيار نسخة الخطة بتتحفظ على السيرفر لطرفي المحادثة. بتشوف مراجعة قبل كل مشاركة أو طلب أو قبول. حذف ملخص محلي مش بيسحب رسالة اتبعتت. إيقاف المتابعة مش بيمسح السجل القديم، وحذف حساب أحد الطرفين بيحذف بيانات المحادثة من الخدمة، مش النسخ اللي احتفظ بيها الطرف التاني."),
  tx("بدء المحادثة بيشارك رسالتك واسمك الظاهر مع الطرف اللي اخترته بس. المتابعة مع مدرب ومشاركة بيانات التمرين ليها موافقة منفصلة."),
  tx("الرسايل بتتحفظ على السيرفر، ومش بتدخل في نسخة بيانات التمرين المحلية. حذف الحساب بيحذف محادثاته من الخدمة، لكن مش بيمسح نسخة أو لقطة شاشة احتفظ بيها الطرف التاني."),
  tx("الصور بتتبعت بموافقة منفصلة. نسخة السيرفر مؤقتة لحد تأكيد حفظ الطرف التاني على جهازه أو 7 أيام. النسخ المحلية مش بتتنقل تلقائي لجهاز تاني، وممكن تضيع مع مسح البيانات أو إعادة التثبيت. بلاغ الصورة مش بيرفقها إلا باختيارك، والنسخة المرفقة بتفضل للمراجعة لحد 30 يوم. مفيش اتصال فيديو داخل التطبيق."),
];

export function Consent({ onAccept }) {
  const [agree, setAgree] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function accept() {
    if (!agree || busy) return;
    setBusy(true); setErr("");
    try { await acceptChatTerms(); onAccept(); } catch (e) { setErr(chatError(e)); setBusy(false); }
  }
  return <section className="pc-consent glass">
    <h2>{tx("قبل أول محادثة")}</h2>
    <ul className="pc-consent-points">
      <li>{tx("ممنوع التحرش أو الإساءة أو الاحتيال أو انتحال الشخصية أو نشر بيانات الغير. الرسائل إرشادات عامة ومش للطوارئ.")}</li>
      <li>{tx("الرسائل بتتحفظ على السيرفر ومش مشفّرة من الطرف للطرف، وصاحب التطبيق بيراجع المحتوى المُبلَّغ عنه بس.")}</li>
      <li>{tx("تقدر تبلّغ أو تحظر أي طرف، وحذف حسابك بيمسح محادثاتك من الخدمة.")}</li>
    </ul>
    <p className="pc-consent-link"><a href={TERMS_URL} target="_blank" rel="noopener noreferrer">{tx("اقرأ الشروط والتفاصيل الكاملة")}</a></p>
    <details className="pc-privacy"><summary>{tx("التفاصيل الكاملة قبل ما توافق")}</summary>
      {CONSENT_DETAILS.map((line, i) => <p key={i}>{line}</p>)}
    </details>
    <label className="pc-check" dir={isEn()?"ltr":"rtl"}><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>{tx("قرأت")} <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">{tx("شروط الاستخدام")}</a> {tx("وموافق عليها. الرسائل بتتحفظ على السيرفر، والطرف اللي بتبعتله يقدر يشوفها.")}</span></label>
    <ErrorBox text={err} /><button type="button" className="btn btn-primary" disabled={!agree || busy} onClick={accept}>{busy ? tx("بيتحفظ...") : tx("موافق، افتح الرسائل")}</button>
  </section>;
}

function Inbox({ role }) {
  const { user } = useAuth();
  const developerSelf = isDeveloperContentUser(user?.id);
  const [identityVersion,setIdentityVersion]=useState(0);
  const [search,setSearch]=useState(""); const [query,setQuery]=useState("");
  useEffect(()=>{const timer=setTimeout(()=>setQuery(search.trim()),250);return()=>clearTimeout(timer);},[search]);
  const nav = useNavigate(); const location = useLocation(); const [rows, setRows] = useState([]); const [contacts, setContacts] = useState([]);
  const [busy, setBusy] = useState(true); const [more, setMore] = useState(false); const [err, setErr] = useState(""); const [starting, setStarting] = useState("");
  const [contactsMore, setContactsMore] = useState(false), [contactsBusy, setContactsBusy] = useState(false);
  const [mutes, setMutes] = useState([]);
  // A draft lives on this device only; the inbox reads it to mark the thread.
  const [drafts, setDrafts] = useState({});
  // The chat tab says so when the system is blocking notifications, instead of
  // leaving someone wondering why messages never pop up.
  const [notifPerm, setNotifPerm] = useState("");
  // Message text search across every conversation, separate from the name search.
  const [msgHits, setMsgHits] = useState([]); const [msgBusy, setMsgBusy] = useState(false);
  const [showFind, setShowFind] = useState(false);
  const [requestBusy, setRequestBusy] = useState("");
  // A coach or doctor opens this inbox while someone waits to talk to them and
  // the list is still empty, because a contact request is not a conversation
  // yet. The request is shown here, above the threads, with its answer buttons.
  const [proReqs, setProReqs] = useState([]); const [proBusy, setProBusy] = useState(""); const [proNote, setProNote] = useState("");
  // The chat bootstrap already carries this account's role, so asking for
  // contact requests costs nothing extra and is skipped for everyone else.
  const isProfessional = role === "coach" || role === "doctor";
  // Long-press on one row opens a sheet with «امسح المحادثة» and its own confirm step.
  const [rowSheet, setRowSheet] = useState(null); const [rowConfirm, setRowConfirm] = useState(false); const [rowBusy, setRowBusy] = useState(false);
  // Archived threads live on this device: the row leaves the main list and
  // waits under «المؤرشفة» with its unread count intact. Nothing is deleted.
  const [archived, setArchived] = useState([]); const [archiveOpen, setArchiveOpen] = useState(false); const [rowNote, setRowNote] = useState("");
  const rowPress = useRef(null); const rowPressedAt = useRef(0);
  // A brand new direct thread from a stranger waits here until it is accepted.
  const requests = rows.filter((r) => r.request_state === "pending" && r.requested_by && r.requested_by !== user?.id);
  const requestIds = new Set(requests.map((r) => r.id));
  const listRows = rows.filter((r) => !requestIds.has(r.id));
  // Archive is a local view: a thread moves between these two lists and keeps
  // its messages, its unread count and the other side's copy untouched.
  const visibleRows = listRows.filter((r) => !archived.includes(r.id));
  const archivedRows = listRows.filter((r) => archived.includes(r.id));
  const archivedUnread = archivedRows.reduce((n, r) => n + Number(r.unread || 0), 0);
  async function answerProRequest(req, action) {
    if (proBusy) return;
    setProBusy(req.id + action); setProNote("");
    try {
      await answerProfessionalRequest(req.id, action);
      setProReqs((old) => old.filter((x) => x.id !== req.id));
      setProNote(action === "accept" ? tx("اتفتح التواصل. هتلاقيه في المحادثات.") : tx("اترفض الطلب."));
      await load();
    } catch (e) { setErr(professionalError(e)); }
    finally { setProBusy(""); }
  }
  async function answerRequest(id, accept) {
    if (requestBusy) return;
    setRequestBusy(id);
    try { await answerChatRequest(id, accept); await load(); }
    catch (e) { setErr(chatError(e)); }
    finally { setRequestBusy(""); }
  }
  function openRowSheet(row) { setRowSheet(row); setRowConfirm(false); setRowNote(""); }
  // Archive is a view on this device: the thread and its messages stay where
  // they are, and the other side sees no change at all.
  function toggleArchive(row) {
    if (!row?.id || !user?.id) return;
    const on = !archived.includes(row.id);
    setArchived(saveArchived(user.id, row.id, on));
    closeRowSheet();
    setRowNote(on ? tx("اتأرشفت. هتلاقيها تحت في المؤرشفة.") : tx("رجعت لمحادثاتك."));
  }
  useEffect(() => { setArchived(listArchived(user?.id)); }, [user?.id]);
  function closeRowSheet() { setRowSheet(null); setRowConfirm(false); }
  function startRowPress(row, event) {
    if (event?.button != null && event.button !== 0) return;
    const x = event?.clientX || 0, y = event?.clientY || 0;
    clearTimeout(rowPress.current?.timer);
    rowPress.current = { x, y, timer: setTimeout(() => { rowPress.current = null; rowPressedAt.current = Date.now(); openRowSheet(row); }, 450) };
  }
  function moveRowPress(event) {
    const current = rowPress.current;
    if (!current) return;
    if (Math.abs((event?.clientX || 0) - current.x) > 10 || Math.abs((event?.clientY || 0) - current.y) > 10) { clearTimeout(current.timer); rowPress.current = null; }
  }
  function endRowPress() { if (rowPress.current) { clearTimeout(rowPress.current.timer); rowPress.current = null; } }
  // The tap that ends a long press must not open the thread as well.
  function rowClick(event) { if (Date.now() - rowPressedAt.current < 700) event.preventDefault(); }
  // Delete for me: the row leaves this inbox only, and the badge follows it.
  async function deleteThread(row) {
    if (rowBusy || !row) return;
    setRowBusy(true);
    try {
      await deleteChatThread(row.id);
      if (!live.current) return;
      setRows((old) => old.filter((x) => x.id !== row.id));
      closeRowSheet(); setErr("");
      scheduleChatUnread(0);
    } catch (e) { if (live.current) setErr(chatError(e)); }
    finally { if (live.current) setRowBusy(false); }
  }
  const contactEpoch = useRef(0);
  const live = useRef(true); const request = useRef(0);
  const load = useCallback(async () => {
    const n = ++request.current; contactEpoch.current++; setBusy(true);
    try {
      const [r, c] = await Promise.all([fetchChatInbox(null, undefined, query), fetchChatContacts()]);
      fetchChatMuteList().then((list) => { if (live.current && n === request.current) setMutes(list || []); }).catch(() => {});
      if (isProfessional) listProfessionalRequests().then((list) => { if (live.current && n === request.current) setProReqs(pendingIncomingRequests(list)); }).catch(() => {});
      if (!live.current || n !== request.current) return;
      setRows(r || []); setContacts(c || []);setIdentityVersion(x=>x+1); setContactsMore(c?.length === 50); setMore(r?.length === 50); setErr("");
    } catch (e) { if (live.current && n === request.current) setErr(chatError(e)); }
    finally { if (live.current && n === request.current) setBusy(false); }
  }, [query, isProfessional]);
  useEffect(() => {
    if (!user?.id) return;
    const sync = () => setDrafts(listChatDrafts(user.id));
    sync();
    const onBack = () => { if (!document.hidden) sync(); };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => { document.removeEventListener("visibilitychange", onBack); window.removeEventListener("focus", onBack); };
  }, [user?.id, rows.length]);
  useEffect(() => { let active = true; getNotificationPermission().then((p) => { if (active) setNotifPerm(p); }).catch(() => {}); return () => { active = false; }; }, []);
  useEffect(() => {
    if (query.length < 2) { setMsgHits([]); setMsgBusy(false); return undefined; }
    let active = true; setMsgBusy(true);
    searchMyMessages(query).then((list) => { if (active) { setMsgHits(list || []); setMsgBusy(false); } }).catch(() => { if (active) { setMsgHits([]); setMsgBusy(false); } });
    return () => { active = false; };
  }, [query]);
  useEffect(() => {
    live.current = true; load();
    const onFocus = () => { if (!document.hidden) load(); };
    const off = subscribeChat(null, onFocus);
    document.addEventListener("visibilitychange", onFocus); window.addEventListener("online", onFocus);
    return () => { live.current = false; request.current++; off(); document.removeEventListener("visibilitychange", onFocus); window.removeEventListener("online", onFocus); };
  }, [load]);
  useEffect(()=>{const ids=[...new Set([...rows.map(x=>x.peer_id),...contacts.map(x=>x.user_id)])];const offs=ids.map(uid=>subscribeIdentity(uid,load));return()=>offs.forEach(off=>off());},[rows.map(x=>x.peer_id).join(","),contacts.map(x=>x.user_id).join(","),load]);
  async function older() {
    if (busy || !rows.length) return;
    setBusy(true); const n = ++request.current;
    try {
      const next = await fetchChatInbox(rows[rows.length - 1], undefined, query);
      if (!live.current || n !== request.current) return;
      setRows((old) => [...old, ...(next || []).filter((r) => !old.some((x) => x.id === r.id))]); setMore(next?.length === 50); setErr("");
    } catch (e) { if (live.current) setErr(chatError(e)); } finally { if (live.current) setBusy(false); }
  }
  async function moreContacts() {
    if (contactsBusy || busy || !contacts.length) return;
    setContactsBusy(true); const n = ++contactEpoch.current;
    try {
      const c = await fetchChatContacts(contacts[contacts.length - 1]);
      if (live.current && n === contactEpoch.current) {
        setContacts((old) => [...old, ...(c || []).filter((r) => !old.some((x) => x.user_id === r.user_id && x.kind === r.kind))]);
        setContactsMore(c?.length === 50);
      }
    } catch (e) { if (live.current) setErr(chatError(e)); }
    finally { if (live.current) setContactsBusy(false); }
  }
  async function open(c) {
    if (starting) return; setStarting(c.user_id); setErr("");
    try { const id = await startChat(c.user_id, c.kind); if (live.current) nav(`/messages/${id}`, { state: location.state }); }
    catch (e) { if (live.current) setErr(chatError(e)); }
    finally { if (live.current) setStarting(""); }
  }
  // One row renders the same way in the main list and under «المؤرشفة».
  const rowNode = (r) => <Link key={r.id} to={`/messages/${r.id}`} state={location.state} className={"pc-thread" + (Number(r.unread) > 0 ? " unread" : "")}
      onPointerDown={(e)=>startRowPress(r,e)} onPointerMove={moveRowPress} onPointerUp={endRowPress} onPointerCancel={endRowPress} onPointerLeave={endRowPress}
      onClick={rowClick} onContextMenu={(e)=>{e.preventDefault();openRowSheet(r);}}>
      <span className="pc-avatar-wrap"><ChatAvatar identityVersion={identityVersion} className="pc-avatar" userId={r.peer_id} label={r.peer_label} developer={r.is_developer}/>{Number(r.unread)>0&&<span className="pc-unread-dot" role="img" aria-label={txf(`{0} رسالة غير مقروءة`,[r.unread])}/>}</span>
      <span className="pc-thread-main"><span className="inbox-title"><strong>{r.peer_label} {r.verified&&<VerifiedBadge developer={r.is_developer}/>}{mutes.includes(r.id)&&<span className="pc-muted-mark" role="img" aria-label={tx("مكتوم")} title={tx("مكتوم")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/><path d="m2 2 20 20"/></svg></span>}</strong><span className="inbox-meta"><time dateTime={r.last_message_at}>{new Date(r.last_message_at).toLocaleDateString()==new Date().toLocaleDateString()?new Date(r.last_message_at).toLocaleTimeString(isEn()?'en-GB':appLocale(),{hour:'2-digit',minute:'2-digit'}):new Date(r.last_message_at).toLocaleDateString(isEn()?'en-GB':appLocale(),{day:'numeric',month:'short'})}</time></span></span><span className="inbox-preview">{drafts[r.id]?<><strong className="pc-draft-tag">{tx("مسودة")}</strong> {drafts[r.id].slice(0,80)}</>:(r.preview||(isEn()?"Start your conversation":"ابدأ أول رسالة"))}</span><small>{chatRoleLabel(r,isEn)}{!r.writable?tx(" · للقراءة بس"):""}</small></span>
    </Link>;
  return <>
    <header className="inbox-head">
      <div className="inbox-head-top">
        <h1>{tx("الرسايل")}</h1>
        <div className="inbox-head-tools">
          <button type="button" disabled={busy} onClick={load} aria-label={isEn()?"Refresh":"تحديث"}><LineIcon name="refresh" size={18}/></button>
          <Link to="/chat-profile" aria-label={isEn()?"My profile and privacy":"ملفي وخصوصية الرسايل"}><LineIcon name="user" size={19}/></Link>
        </div>
      </div>
      <div className="inbox-search-row">
        <label className="inbox-search"><LineIcon name="search" size={18}/><input aria-label={isEn()?"Search your conversations":"بحث في محادثاتك"} type="search" maxLength={80} value={search} onChange={e=>setSearch(e.target.value)} placeholder={isEn()?"Search conversations":"بحث في محادثاتك"}/></label>
        <button type="button" className={"inbox-find"+(showFind?" active":"")} aria-expanded={showFind} onClick={()=>setShowFind(x=>!x)}>{isEn()?"New":"جديد"}</button>
      </div>
      {showFind && <div className="inbox-find-panel"><UsernameSearch/><Link to="/professionals" className="inbox-find-link">{isEn()?"Suggested coaches and doctors":"مدربين ودكاترة مقترحين"}<span aria-hidden="true">↗</span></Link></div>}
    </header>
    {notifPerm === "denied" && <p className="pc-notif-off glass" role="status">{isEn()?"Notifications are off, so new messages arrive only when you open the app. Turn them on in Android settings, Apps, GYMAK, Notifications.":"الإشعارات مقفولة، فالرسايل الجديدة مش بتيجي غير لما تفتح التطبيق. افتحها من إعدادات أندرويد، التطبيقات، GYMAK، الإشعارات."}</p>}
    {developerSelf && <Link to="/chat-profile" className="pc-thread developer-row"><span className="developer-icon"><img src="/icon-192.png" alt=""/></span><span className="pc-thread-main"><span className="inbox-title"><strong>{isEn()?"GYMAK developer":"مطور GYMAK"} <VerifiedBadge developer/></strong></span><span className="inbox-preview">{isEn()?"Your pinned developer card":"حسابك المثبت للمستخدمين"}</span></span><LineIcon name="chat" size={18}/></Link>}
    {contacts.filter(c=>c.is_developer).map(c=><button type="button" className="pc-thread developer-row" key={c.user_id} disabled={!!starting} onClick={()=>open(c)}><span className="developer-icon"><img src="/icon-192.png" alt=""/></span><span className="pc-thread-main"><span className="inbox-title"><strong>{c.label} <VerifiedBadge developer/></strong></span><span className="inbox-preview">{isEn()?"Contact the app developer":"تواصل مع مطور التطبيق"}</span></span><LineIcon name="chat" size={18}/></button>)}
    <ErrorBox text={err} />
    {!busy && !err && listRows.length === 0 && requests.length === 0 && <p className="pc-empty glass">{tx("لسه مفيش محادثات. افتح المدربين المقترحين لطلب تواصل، أو اختار جهة مقبولة من تحت.")}</p>}
    {(proReqs.length > 0 || proNote) && <div className="inbox-requests inbox-pro-requests" aria-label={tx("طلبات التواصل")}>
      <div className="inbox-pro-title">{tx("طلبات تواصل مستنية ردك")}</div>
      {proReqs.map((r) => <div className="pc-thread inbox-pro-req" key={r.id}>
        <span className="pc-thread-main">
          <span className="inbox-title"><strong>{r.peer_label || tx("عضو")}</strong></span>
          <span className="inbox-preview">{tx("عايز يتواصل معاك")}{CHAT_ROLE_LABELS[r.kind] ? " · " + CHAT_ROLE_LABELS[r.kind] : ""}</span>
          <span className="inbox-request-actions">
            <button type="button" className="btn btn-primary" disabled={!!proBusy} onClick={() => answerProRequest(r, "accept")}>{proBusy === r.id + "accept" ? tx("بيتحفظ...") : tx("قبول")}</button>
            <button type="button" className="pc-small" disabled={!!proBusy} onClick={() => answerProRequest(r, "decline")}>{tx("رفض")}</button>
          </span>
        </span>
        <small className="inbox-pro-hint">{tx("القبول بيفتح رسائل خاصة بس، مش متابعة تمرين.")}</small>
      </div>)}
      {proNote && <p className="inbox-pro-note" role="status">{proNote}</p>}
    </div>}
    {requests.length > 0 && <div className="inbox-requests">
      <p className="pc-hint" role="status">{tx("طلبات رسايل من ناس مش في محادثاتك.")}</p>
      {requests.map((r) => <div className="pc-thread" key={r.id}>
        <span className="pc-thread-main"><span className="inbox-title"><strong>{r.peer_label || tx("عضو")}</strong></span>
          <span className="inbox-preview">{r.preview || (isEn() ? "Wants to message you" : "عايز يبعتلك رسالة")}</span>
          <span className="inbox-request-actions"><button type="button" className="btn btn-primary" disabled={!!requestBusy} onClick={() => answerRequest(r.id, true)}>{tx("قبول")}</button><button type="button" className="pc-small" disabled={!!requestBusy} onClick={() => answerRequest(r.id, false)}>{tx("رفض")}</button></span>
        </span>
      </div>)}
    </div>}
    <div className="pc-list inbox-list">{visibleRows.map(rowNode)}</div>
    {rowNote && <p className="pc-hint" role="status">{rowNote}</p>}
    {archivedRows.length > 0 && <div className="inbox-archive">
      <button type="button" className="inbox-archive-head" aria-expanded={archiveOpen} onClick={()=>setArchiveOpen(x=>!x)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></svg>
        <span>{tx("المؤرشفة")}</span>
        <small>{txf("{0} محادثة",[archivedRows.length])}</small>
        {archivedUnread>0 && <span className="pc-unread-dot" role="img" aria-label={txf("{0} رسالة غير مقروءة",[archivedUnread])}/>}
      </button>
      {archiveOpen && <div className="pc-list inbox-list">{archivedRows.map(rowNode)}</div>}
    </div>}
    {more && <button type="button" className="pc-small" disabled={busy} onClick={older}>{tx("محادثات أقدم")}</button>}
    {query.length >= 2 && <div className="inbox-msg-hits">
      <p className="pc-hint" role="status">{msgBusy ? tx("بيدور في رسايلك...") : msgHits.length ? txf(`رسايل فيها «{0}»`, [query]) : tx("مفيش رسايل فيها الكلمة دي.")}</p>
      {msgHits.map((h) => <button type="button" key={h.message_id} className="pc-thread" onClick={() => nav(`/messages/${h.conversation_id}`, { state: { jumpTo: h.message_id } })}>
        <span className="pc-thread-main"><span className="inbox-title"><strong>{h.peer_label || tx("محادثة")}</strong><span className="inbox-meta"><time dateTime={h.created_at}>{new Date(h.created_at).toLocaleDateString(appLocale(), { day: "numeric", month: "short" })}</time></span></span>
          <span className="inbox-preview">{h.body}</span></span>
      </button>)}
    </div>}
    <details className="inbox-start-fold"><summary>{isEn()?"Other available contacts":"جهات التواصل المتاحة"}</summary>
    <p className="pc-hint">{tx("الأشخاص اللي قبلوا طلب تواصلك، ومدربيك اللي وافقت على متابعتهم. الصفة مش توثيق مهني.")}</p>
    <div className="pc-list">{contacts.filter(c=>!c.is_developer).map((c) => <button type="button" className="pc-contact glass" key={`${c.user_id}-${c.kind}`} disabled={!!starting} onClick={() => open(c)}>
      <span><strong>{c.label} {c.verified&&<VerifiedBadge/>}</strong><small>{CHAT_ROLE_LABELS[c.kind]}</small></span><span>{starting === c.user_id ? tx("بيفتح...") : tx("افتح المحادثة ←")}</span>
    </button>)}</div>
    {contactsMore && <button type="button" className="pc-small" disabled={busy || contactsBusy} onClick={moreContacts}>{tx("جهات محادثة أكتر")}</button>}
    {busy && !rows.length && !contacts.length && <Skeleton rows={4} label={tx("بنحمّل المحادثات")}/>}
    {!busy && !contacts.length && <p className="pc-empty glass">{tx("مفيش حد متاح تبدأ معاه محادثة دلوقتي. لقبول دعوة مدربك، افتح")} <Link to="/coach">{tx("مدربيني")}</Link>.</p>}
    </details><details className="role-request-fold"><summary>{isEn()?"Apply as a coach or doctor":"طلب الانضمام كمدرب أو دكتور"}</summary><RoleRequestPanel/></details>
    {rowSheet && <div className="pc-actions-backdrop inbox-actions-backdrop" onClick={(e)=>{if(e.target===e.currentTarget)closeRowSheet();}}><section className="pc-actions-sheet" role="dialog" aria-modal="true" aria-label={tx("خيارات المحادثة")} onKeyDown={(e)=>{if(e.key==='Escape')closeRowSheet();if(e.key==='Tab'){const ns=[...e.currentTarget.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===ns[0]){e.preventDefault();ns.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===ns.at(-1)){e.preventDefault();ns[0]?.focus();}}}}><span className="pc-sheet-handle"/><h2>{rowSheet.peer_label||tx("محادثة")}</h2><p className="pc-action-preview">{rowSheet.preview||tx("لسه مفيش رسائل")}</p>
      {rowConfirm
        ? <div className="pc-role-editor"><p>{tx("هتتشال من محادثاتك إنت بس. الطرف التاني مش هيحصله أي تغيير، ومفيش رسالة هتتمسح. لو وصلك منه رسالة جديدة، المحادثة هترجع تاني زي ما هي.")}</p><button type="button" disabled={rowBusy} onClick={()=>deleteThread(rowSheet)}>{rowBusy?tx("بيتمسح..."):tx("تأكيد")}</button><button type="button" disabled={rowBusy} onClick={()=>setRowConfirm(false)}>{tx("إلغاء")}</button></div>
        : <><button type="button" autoFocus disabled={rowBusy} onClick={()=>toggleArchive(rowSheet)}>{archived.includes(rowSheet.id)?tx("إلغاء الأرشفة"):tx("أرشفة المحادثة")}</button>
          <button type="button" disabled={rowBusy} onClick={()=>setRowConfirm(true)}>{tx("امسح المحادثة")}</button></>}
      {!rowConfirm && <button type="button" className="pc-action-cancel" onClick={closeRowSheet}>{tx("إلغاء")}</button>}</section></div>}
    <PrivacyNote />
  </>;
}

function MessageText({ body }) {
  const [opening, setOpening] = useState(false); const [err, setErr] = useState("");
  async function open(event, href) {
    const safe = safeChatUrl(href);
    if (!safe) { event.preventDefault(); return; }
    // No preview or request is made before this deliberate tap.
    if (!Capacitor.isNativePlatform()) return;
    event.preventDefault(); if (opening) return; setOpening(true); setErr("");
    try { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url: safe.href }); }
    catch { setErr(tx("الرابط متفتحش. جرب تاني أو انسخه وافتحه بنفسك.")); }
    finally { setOpening(false); }
  }
  return <><p className="pc-message-text">{splitChatLinks(body).map((part, i) => part.href ? <a key={i} href={part.href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer" onClick={(event) => open(event, part.href)}>{part.text}<small className="pc-link-host" dir="ltr">{part.host}</small></a> : <span key={i}>{part.text}</span>)}</p>{err && <small role="alert">{err}</small>}</>;
}

function chatDay(value) { return new Date(value).toLocaleDateString(appLocale(), {day:"numeric",month:"long",year:"numeric"}); }
function chatTime(value) { return new Date(value).toLocaleTimeString(appLocale(), {hour:"2-digit",minute:"2-digit"}); }
function careWhen(value) { try { return new Date(value).toLocaleString(appLocale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } }

// A plan version or an appointment request, shown where it happened in the
// thread. The panel that owns the record is one tap away.
function CareCard({ event, onOpen }) {
  const label = event.type === "training" ? tx("نسخة خطة تمرين") : event.type === "plan" ? tx("خطة تغذية") : tx("ميعاد متابعة");
  return <article className={`pc-care-card ${event.type}`} aria-label={label}>
    <span className="pc-care-eyebrow">{label}</span>
    {event.type === "appointment"
      ? <><strong>{careWhen(event.detail)}</strong><p className="pc-care-when">{event.statusLabel}{event.minutes ? ` · ${txf("{0} دقيقة", [event.minutes])}` : ""}</p></>
      : <><strong>{event.title}</strong>{event.version ? <p className="pc-care-when">{txf("نسخة {0}", [event.version])}</p> : null}</>}
    {event.note ? <p className="pc-care-note">{event.note}</p> : null}
    <button type="button" className="pc-small" onClick={onOpen}>{event.type === "appointment" ? tx("افتح المواعيد") : tx("افتح التفاصيل")}</button>
  </article>;
}
// One page of rendered messages at a time in a long thread.
const RENDER_STEP = 80;
function Thread({ id, userId }) {
  const [actionMessage,setActionMessage]=useState(null);
  const [forwarding,setForwarding]=useState(null),[forwardRows,setForwardRows]=useState([]),[forwardBusy,setForwardBusy]=useState(false),[forwardErr,setForwardErr]=useState("");
  const [forwardQuery,setForwardQuery]=useState("");
  const [headMenu,setHeadMenu]=useState(false),[searchOpen,setSearchOpen]=useState(false),[searchQ,setSearchQ]=useState(""),[searchAt,setSearchAt]=useState(0),[atBottom,setAtBottom]=useState(true);const scrollBox=useRef(null),[attachOpen,setAttachOpen]=useState(false),[emojiOpen,setEmojiOpen]=useState(false),[emojiTab,setEmojiTab]=useState("faces"),[peerPresence,setPeerPresence]=useState(null),[starred,setStarred]=useState(()=>new Set()),[starredRows,setStarredRows]=useState([]),[starredOpen,setStarredOpen]=useState(false);
  const [confirmDelete,setConfirmDelete]=useState(null); const [deleteBusy,setDeleteBusy]=useState(false);
  const [receipt,setReceipt]=useState(null);const [identityVersion,setIdentityVersion]=useState(0);
  const [photo,setPhoto]=useState(null),[photoBusy,setPhotoBusy]=useState(false),[photoAgree,setPhotoAgree]=useState(false),[photoError,setPhotoError]=useState("");
  const [voiceBusy,setVoiceBusy]=useState(false),[voiceErr,setVoiceErr]=useState(""),[rec,setRec]=useState(null);
  const location = useLocation(); const nav=useNavigate();
  useEffect(()=>{if(location.state?.proposedDraft)nav(location.pathname,{replace:true,state:null});},[]);
  const [thread, setThread] = useState(null); const [rows, setRows] = useState([]);
  // A draft and its pending send nonce come back from this device, so a reload
  // never loses what was typed and a retry cannot send the same text twice.
  const restoredDraft = useRef(readChatDraft(userId, id));
  const [draft, setDraft] = useState(() => String(location.state?.draftOwner===userId ? location.state?.proposedDraft || "" : restoredDraft.current?.body || "").slice(0,CHAT_MAX_LENGTH));
  const [replyTo, setReplyTo] = useState(null);
  const [quoted, setQuoted] = useState({});
  const quotedTried = useRef(new Set());
  const [hidden, setHidden] = useState([]);
  const [muted, setMuted] = useState(false); const [muteBusy, setMuteBusy] = useState(false);
  const [careEvents, setCareEvents] = useState([]); const [careTick, setCareTick] = useState(0);
  const [reactions, setReactions] = useState({}); const [openTime, setOpenTime] = useState(null);
  const [highlight, setHighlight] = useState(null); const [jumpNote, setJumpNote] = useState("");
  const nodes = useRef(new Map()); const longPress = useRef(null);
  const [busy, setBusy] = useState(true); const [sending, setSending] = useState(false); const [olderBusy, setOlderBusy] = useState(false);
  const [more, setMore] = useState(false); const [err, setErr] = useState(""); const [sendErr, setSendErr] = useState("");
  const [renderCap, setRenderCap] = useState(RENDER_STEP);
  // True when the thread on screen came from this device instead of the server.
  const [stale, setStale] = useState(false);
  const [myBlocks, setMyBlocks] = useState([]); const [blockBusy, setBlockBusy] = useState(false);
  const [showTools,setShowTools]=useState(false);
  const [showAppointments,setShowAppointments]=useState(false);
  const [showHistory,setShowHistory]=useState(false);
  const [showPlan,setShowPlan]=useState(false);
  const [showSearch,setShowSearch]=useState(false);
  const [pinBusy,setPinBusy]=useState(false);
  // The other side is typing: a realtime hint, nothing stored anywhere.
  const [peerTyping,setPeerTyping]=useState(false); const typing=useRef(null);
  const [editing,setEditing]=useState(null),[editText,setEditText]=useState(""),[editBusy,setEditBusy]=useState(false),[editErr,setEditErr]=useState("");
  const loadedRows=useRef([]); loadedRows.current=rows;
  // A search result opens the thread and lands on the message it found.
  const jumpRef = useRef(location.state?.jumpTo || null);
  useEffect(() => {
    if (!jumpRef.current || busy || !thread) return;
    const target = jumpRef.current; jumpRef.current = null;
    nav(location.pathname, { replace: true, state: null });
    jumpToMessage(target);
  }, [busy, thread?.id]);
  const [report, setReport] = useState(null); const [note, setNote] = useState("");
  const [online, setOnline] = useState(navigator.onLine); const live = useRef(true); const request = useRef(0); const pending = useRef(restoredDraft.current?.nonce ? { body: restoredDraft.current.body, id: restoredDraft.current.nonce, reply: null } : null); const end = useRef(null); const first = useRef(true);
  const draftRef = useRef(draft); draftRef.current = draft; const moreRef = useRef(more); moreRef.current = more;
  const load = useCallback(async () => {
    const n = ++request.current;
    try {
      const t = await fetchChatThread(id);
      if (!live.current || n !== request.current) return;
      if (!t) { setThread(null); setRows([]); setErr(tx("المحادثة مش موجودة أو مش متاحة لحسابك.")); setBusy(false); return; }
      const messages = await fetchChatMessages(id);
      const olderIds = loadedRows.current.filter(m => !messages.some(x => x.id === m.id)).map(m => m.id);
      if (olderIds.length) messages.push(...await refreshChatMessages(id, olderIds));
      if (!live.current || n !== request.current) return;
      setThread(t); setIdentityVersion(x=>x+1);setRows((old) => mergeChatMessages(old, messages)); setErr(""); setStale(false);
      // A message the server says is gone for both sides is tombstoned here
      // too, so a later offline open cannot bring it back from the cache.
      const gone = messages.filter((m) => m?.deleted_for_all).map((m) => m.id);
      if (gone.length) markDeletedForAll(userId, id, gone).catch(() => {});
      saveThreadCache(userId, id, messages).catch(() => {});
      fetchChatHiddenIds(id).then((v) => { if (live.current && n === request.current) setHidden(v || []); }).catch(() => {});
      fetchChatReactions(id).then((map) => { if (live.current && n === request.current) setReactions(map || {}); }).catch(() => {});
      const through=Math.max(0,...messages.map(m=>Number(m.seq)));
      acknowledgeChat(id,through,false).catch(()=>{});
      receiptStatus(id).then(x=>{if(live.current&&n===request.current)setReceipt(x);}).catch(()=>{});
      if (first.current) { setMore(messages.length === 50); first.current = false; }
      fetchMyChatBlocks().then((b) => { if (live.current && n === request.current) setMyBlocks(b || []); }).catch(() => {});

    } catch (e) {
      // No network: show the page kept on this device instead of an error.
      const cached = await readThreadCache(userId, id);
      if (!live.current || n !== request.current) return;
      if (cached.length) { setRows((old) => (old.length ? old : cached)); setStale(true); setErr(""); }
      else setErr(chatError(e));
    }
    finally { if (live.current && n === request.current) setBusy(false); }
  }, [id, userId]);
  useEffect(() => {
    live.current = true; load();
    const update = () => { setOnline(navigator.onLine); if (!document.hidden && navigator.onLine) load(); };
    const off = subscribeChat(id, update);
    document.addEventListener("visibilitychange", update); window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { live.current = false; request.current++; off(); document.removeEventListener("visibilitychange", update); window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, [id, load]);
  useEffect(()=>subscribeIdentity(thread?.peer_id,load),[thread?.peer_id,load]);
  // Typing rides on a broadcast channel for this conversation only, so it needs
  // no table, no migration and no server deploy. A signal stops on its own.
  useEffect(() => {
    if (!id || !userId || !thread?.peer_id) return undefined;
    const handle = subscribeTyping(id, userId, (on) => { if (live.current) setPeerTyping(!!on); });
    typing.current = handle;
    return () => { typing.current = null; setPeerTyping(false); handle.stop(); };
  }, [id, userId, thread?.peer_id]);
  // Draft text and its pending nonce survive closing the page.
  useEffect(() => { const t = setTimeout(() => { saveChatDraft(userId, id, draft, pending.current?.id || null); }, 350); return () => clearTimeout(t); }, [draft, userId, id]);
  useEffect(() => () => { saveChatDraft(userId, id, draftRef.current, pending.current?.id || null); }, [userId, id]);
  // Mute is per account and per conversation; absence of a row means not muted.
  useEffect(() => { let active = true; fetchChatMuteList().then((list) => { if (active) setMuted((list || []).includes(id)); }).catch(() => {}); return () => { active = false; }; }, [id]);
  // Plan versions and appointment requests become cards in the thread.
  useEffect(() => { let active = true; setCareEvents([]); if (!["coach","doctor"].includes(thread?.kind)) return () => { active = false; }; fetchCareTimeline(id, thread.kind).then((list) => { if (active) setCareEvents(list || []); }).catch(() => {}); return () => { active = false; }; }, [id, thread?.kind, careTick]);
  // Quoted text outside the loaded window is fetched once, never guessed.
  useEffect(() => { const missing = [...new Set(rows.map((m) => m.reply_to).filter(Boolean))].filter((mid) => !rows.some((x) => x.id === mid) && !quotedTried.current.has(mid)); if (!missing.length) return; missing.forEach((mid) => quotedTried.current.add(mid)); refreshChatMessages(id, missing).then((list) => { if (!live.current) return; setQuoted((old) => { const next = { ...old }; for (const m of list || []) next[m.id] = m; return next; }); }).catch(() => {}); }, [rows, id]);
  // A search jump lands on the message, then the highlight fades on its own.
  useEffect(() => { if (!highlight) return; const el = nodes.current.get(highlight); if (el) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch { /* jsdom */ } } const t = setTimeout(() => { if (live.current) setHighlight(null); }, 4000); return () => clearTimeout(t); }, [highlight]);
  useEffect(() => { if (!olderBusy) end.current?.scrollIntoView({ block: "end", behavior: "auto" }); }, [rows[rows.length - 1]?.id, olderBusy]);
  // Ticks are re-read when the thread comes back to the front and a few seconds
  // after anything changes, so a read receipt lands without leaving the screen.
  const refreshReceipt = useCallback(async () => { try { const x = await receiptStatus(id); if (live.current) setReceipt(x); } catch { /* keep the last known state */ } }, [id]);
  useEffect(() => { const t = setTimeout(refreshReceipt, 3000); return () => clearTimeout(t); }, [rows.length, refreshReceipt]);
  useEffect(() => {
    const markDisplayed = () => {
      const last = rows[rows.length - 1];
      if (last && !document.hidden && document.hasFocus()) {markChatRead(id, last.seq).catch(() => {});acknowledgeChat(id,last.seq,true).catch(()=>{});refreshReceipt();}
    };
    markDisplayed(); document.addEventListener("visibilitychange", markDisplayed);window.addEventListener("focus",markDisplayed);
    return () => {document.removeEventListener("visibilitychange", markDisplayed);window.removeEventListener("focus",markDisplayed);};
  }, [id, rows[rows.length - 1]?.seq, refreshReceipt]);
  async function pickPhoto(e){const file=e.target.files?.[0];e.target.value="";if(!file||photoBusy)return;setPhotoBusy(true);setPhotoError("");try{const blob=await prepareChatPhoto(file);setPhoto({blob,url:URL.createObjectURL(blob),nonce:newChatNonce()});setPhotoAgree(false);}catch{setPhotoError(isEn()?"Choose a JPEG, PNG or WebP photo below 5 MB.":"اختار صورة JPEG أو PNG أو WebP أصغر من 5 ميجا.");}finally{setPhotoBusy(false);}}
  // WhatsApp gesture: hold the mic to record, slide left to cancel, or tap the
  // lock to keep recording hands-free.
  function voiceDown(e){if(voiceBusy||rec||sending||!online)return;try{e.currentTarget.setPointerCapture?.(e.pointerId);}catch{}setVoiceErr("");setVoiceBusy(true);startVoiceNote().then(()=>{setRec({startedAt:Date.now(),x0:e.clientX,cancel:false,locked:false});}).catch(err=>setVoiceErr(voiceSendError(err,isEn()))).finally(()=>setVoiceBusy(false));}
  function voiceMove(e){setRec(old=>{if(!old||old.locked)return old;const cancel=e.clientX-old.x0<-70;return cancel===old.cancel?old:{...old,cancel};});}
  function voiceUp(){setRec(old=>{if(!old||old.locked)return old;if(old.cancel){void dropVoice();return null;}void stopVoice();return null;});}
  function lockVoice(){setRec(old=>old?{...old,locked:true,cancel:false}:old);}
  async function stopVoice(){if(!rec)return;setVoiceBusy(true);setVoiceErr("");try{const note=await finishVoiceNote();setRec(null);const m=await sendVoice(userId,id,newChatNonce(),note.blob,note.ms);setRows(old=>mergeChatMessages(old,[m]));}catch(e){setRec(null);setVoiceErr(voiceSendError(e,isEn()));}finally{setVoiceBusy(false);}}
  async function dropVoice(){setRec(null);await cancelVoiceNote();setVoiceErr("");}
  async function deliverPhoto(){if(!photo||!photoAgree||photoBusy)return;setPhotoBusy(true);setPhotoError("");try{const m=await sendPhoto(userId,id,photo.nonce,photo.blob);setRows(old=>mergeChatMessages(old,[m]));URL.revokeObjectURL(photo.url);setPhoto(null);}catch(e){setPhotoError(photoSendError(e,isEn()));}finally{setPhotoBusy(false);}}
  async function older() {
    if (olderBusy || !rows.length) return;
    // Items already loaded but outside the window come back before a fetch.
    if (items.length > renderCap) { setRenderCap((n) => n + RENDER_STEP); return; }
    setOlderBusy(true);
    try { const msgs = await fetchChatMessages(id, rows[0].seq); if (live.current) { setRows((old) => mergeChatMessages(msgs, old)); setMore(msgs.length === 50); } }
    catch (e) { if (live.current) setErr(chatError(e)); } finally { if (live.current) setOlderBusy(false); }
  }
  async function send(event) {
    event.preventDefault(); if (sending || !thread?.writable || !online) return;
    const v = validateChatMessage(draft); if (!v.ok) { setSendErr(v.error); return; }
    const reply = replyTo?.id || null;
    // The nonce is reused only for the exact same text and the same quote, so a
    // retry after a network drop asks the server for the same message again.
    if (!pending.current || pending.current.body !== v.body || (pending.current.reply || null) !== reply) pending.current = { body: v.body, id: newChatNonce(), reply };
    setSending(true); setSendErr("");
    try {
      const row = await sendChatMessage(id, v.body, pending.current.id, undefined, reply);
      if (!live.current) return;
      setRows((old) => mergeChatMessages(old, [row])); setDraft(""); setReplyTo(null); clearChatDraft(userId, id); const input=document.getElementById("private-chat-draft");if(input)input.style.height="46px"; pending.current = null; await load();
    } catch (e) { if (live.current) { setSendErr(txf(`{0} لو الإرسال مش مؤكد، اضغط إرسال بنفس النص لإعادة المحاولة من غير تكرار.`, [chatError(e)])); if (/chat_read_only|chat_blocked|chat_not_allowed|consent_required/.test(e?.message || "")) load(); } }
    finally { if (live.current) setSending(false); }
  }
  async function saveEdit(event) {
    event.preventDefault(); if (editBusy || !editing || !thread?.writable || !online) return;
    const valid=validateChatMessage(editText); if(!valid.ok){setEditErr(valid.error);return;}
    setEditBusy(true); setEditErr("");
    try { const updated=await editChatMessage(id,editing,valid.body); if(!live.current)return;
      setRows(old=>mergeChatMessages(old,[updated])); setEditing(null); setNote(tx("اتحفظ التعديل. الطرف التاني هيشوف علامة معدّلة."));
    } catch(e) { if(live.current){setEditErr(chatError(e));if(/message_edit_conflict/.test(e?.message||""))load();} }
    finally {if(live.current)setEditBusy(false);}
  }
  const blockedByMe = !!thread && myBlocks.some((b) => b.blocked_id === thread.peer_id);
  async function toggleBlock() {
    if (blockBusy || !thread) return; setBlockBusy(true); setNote("");
    try {
      if (blockedByMe) { await unblockChatUser(thread.peer_id); setNote(tx("اتلغى الحظر. الرسايل الجديدة رجعت متاحة لو المتابعة لسه شغالة.")); }
      else { await blockChatUser(thread.peer_id); setNote(tx("اتحظر المستخدم. الرسايل الجديدة بينكم متوقفة في الاتجاهين.")); }
      await load();
    } catch (e) { if (live.current) setErr(chatError(e)); }
    finally { if (live.current) setBlockBusy(false); }
  }
  async function toggleMute() {
    if (muteBusy || !thread) return; setMuteBusy(true); setNote("");
    const next = !muted;
    try {
      await setChatMute(id, next);
      if (!live.current) return;
      setMuted(next);
      setNote(next ? tx("كتمت إشعارات المحادثة دي. الرسايل لسه بتوصلك هنا زي العادي.") : tx("إشعارات المحادثة دي رجعت."));
    } catch (e) { if (live.current) setNote(chatError(e)); }
    finally { if (live.current) setMuteBusy(false); }
  }
  async function react(m, emoji) {
    if (!m) return;
    const mine = (reactions[m.id] || []).find((chip) => chip.mine && chip.emoji === emoji);
    try {
      const chips = await reactToChatMessage(id, m.id, mine ? "" : emoji);
      if (live.current) setReactions((old) => ({ ...old, [m.id]: chips || [] }));
    } catch (e) { if (live.current) setNote(chatError(e)); }
  }
  async function copyMessage(m) {
    setActionMessage(null);
    const text = String(m.body || "");
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement("textarea");
        area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
        document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove();
      }
      if (live.current) setNote(tx("اتنقل نص الرسالة."));
    } catch { if (live.current) setNote(tx("النسخ متمش. حدد النص وانسخه بنفسك.")); }
  }
  // Forwarding a text message means sending the same text to another thread;
  // photos and voice notes would need their bytes re-uploaded, so they are not
  // offered here rather than half-working.
  async function openForward(m) {
    setActionMessage(null); setForwarding(m); setForwardErr(""); setForwardRows([]); setForwardQuery("");
    try { const list = await fetchChatInbox(null); setForwardRows((list?.rows || list || []).filter((r) => r.id !== id && r.writable !== false)); }
    catch (e) { setForwardErr(chatError(e)); }
  }
  async function doForward(row) {
    if (!forwarding || forwardBusy) return;
    setForwardBusy(true); setForwardErr("");
    try {
      await sendChatMessage(row.id, forwarding.body, newChatNonce());
      setForwarding(null); setNote(tx("الرسالة اتحوّلت."));
    } catch (e) { setForwardErr(chatError(e)); }
    finally { setForwardBusy(false); }
  }
  // Presence: tell the server I am here at most once a minute, and read the
  // other side's at the same slow cadence. Nothing here runs in the background
  // or while the tab is hidden.
  useEffect(()=>{
    if(!id||!online)return;
    let alive=true;
    const beat=async()=>{
      if(document.visibilityState!=='visible')return;
      try{await touchChatPresence();}catch{}
      try{const peer=await fetchPeerPresence(id);if(alive)setPeerPresence(peer||null);}catch{}
    };
    void beat();
    const timer=setInterval(()=>{void beat();},60000);
    return()=>{alive=false;clearInterval(timer);};
  },[id,online]);

  useEffect(()=>{
    if(!starredOpen)return;
    let alive=true;
    (async()=>{try{const list=await fetchStarredMessages(80);if(alive)setStarredRows(Array.isArray(list)?list:[]);}catch{if(alive)setStarredRows([]);}})();
    return()=>{alive=false;};
  },[starredOpen]);

  async function toggleStar(m){
    if(!m)return;
    const on=!starred.has(m.id);
    setStarred(old=>{const next=new Set(old);if(on)next.add(m.id);else next.delete(m.id);return next;});
    try{await starChatMessage(m.id,on);setNote(tx(on?"اتميزت بنجمة.":"النجمة اتشالت."));}
    catch(e){setStarred(old=>{const next=new Set(old);if(on)next.delete(m.id);else next.add(m.id);return next;});setNote(chatError(e));}
  }

  // The app stores no presence, so the header names what it actually has: the
  // time of the last message in this thread.
  // "متصل الآن" inside two minutes, otherwise the stored last-seen time; nothing
  // at all when the other side hid it.
  const presenceLine = (() => {
    if (!peerPresence?.visible || !peerPresence?.last_seen_at) return "";
    const seen = Date.parse(peerPresence.last_seen_at);
    if (!Number.isFinite(seen)) return "";
    if (Date.now() - seen < 120000) return tx("متصل الآن");
    return `${tx("آخر ظهور")} ${new Date(seen).toLocaleString(isEn()?"en-GB":appLocale(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}`;
  })();
  // In-chat search: WhatsApp puts the field in the header and steps through
  // matches. This searches the messages already loaded on the device.
  const searchNeedle = searchQ.trim().toLowerCase();
  const searchHits = searchNeedle ? rows.filter((m) => String(m.body || "").toLowerCase().includes(searchNeedle)) : [];
  const searchHit = searchHits.length ? searchHits[Math.min(searchAt, searchHits.length - 1)] : null;
  function stepSearch(step) {
    if (!searchHits.length) return;
    const next = (Math.min(searchAt, searchHits.length - 1) + step + searchHits.length) % searchHits.length;
    setSearchAt(next);
    jumpToMessage(searchHits[next].id);
  }
  function openSearch() { setSearchOpen(true); setHeadMenu(false); setSearchAt(0); }
  function closeSearch() { setSearchOpen(false); setSearchQ(""); setSearchAt(0); }
  const lastSeenAt = (rows.length?rows[rows.length-1].created_at:null)||thread?.last_message_at||null;
  const shownForwardRows = forwardRows.filter((r) => !forwardQuery.trim() || String(r.peer_label||"").toLowerCase().includes(forwardQuery.trim().toLowerCase()));
  async function deleteForAll(m) {
    if (!m || deleteBusy) return;
    setDeleteBusy(true); setNote("");
    try {
      await deleteChatForAll(id, m.id);
      const left = rows.filter((x) => x.id !== m.id);
      setRows(left);
      setActionMessage(null); setConfirmDelete(null);
      // The cache must not resurrect it offline on this device either.
      await markDeletedForAll(userId, id, m.id);
      await saveThreadCache(userId, id, left);
      setNote(tx("اتحذفت الرسالة للطرفين."));
    } catch (e) { setNote(chatError(e)); }
    finally { setDeleteBusy(false); }
  }
  async function hideForMe(m) {
    setActionMessage(null);
    try {
      await hideChatMessage(id, m.id, true);
      if (!live.current) return;
      setHidden((old) => (old.includes(m.id) ? old : [...old, m.id]));
      if (replyTo?.id === m.id) setReplyTo(null);
      setNote(tx("اتشالت من عندك بس. الطرف التاني لسه شايفها."));
    } catch (e) { if (live.current) setNote(chatError(e)); }
  }
  // Jump from a search result or a quote: load older pages until the message is
  // here, then highlight it. Never claims to have found something it did not.
  async function jumpToMessage(messageId) {
    if (!messageId) return;
    setShowSearch(false); setJumpNote("");
    if (hidden.includes(messageId)) { setJumpNote(tx("الرسالة دي متشالة من عندك.")); return; }
    if (rows.some((m) => m.id === messageId)) { setHighlight(messageId); return; }
    if (!rows.length) { setJumpNote(tx("مقدرناش نلاقي الرسالة دي في المحادثة.")); return; }
    setOlderBusy(true);
    let list = rows; let guard = 0;
    try {
      while (guard++ < 20 && moreRef.current) {
        const older = await fetchChatMessages(id, list[0].seq);
        if (!live.current) return;
        if (!older.length) { setMore(false); break; }
        list = mergeChatMessages(older, list);
        setRows(list);
        if (list.some((m) => m.id === messageId)) break;
        if (older.length < 50) { setMore(false); break; }
      }
    } catch (e) { if (live.current) setErr(chatError(e)); }
    finally { if (live.current) setOlderBusy(false); }
    if (!live.current) return;
    if (list.some((m) => m.id === messageId)) { setRenderCap((n) => Math.max(n, list.length)); setHighlight(messageId); }
    else setJumpNote(tx("الرسالة أقدم من الصفحات اللي حمّلناها. جرّب تحميل رسائل أقدم."));
  }
  function startLongPress(m, event) {
    if (event?.button != null && event.button !== 0) return;
    const x = event?.clientX || 0, y = event?.clientY || 0;
    clearTimeout(longPress.current?.timer);
    longPress.current = { x, y, timer: setTimeout(() => { longPress.current = null; setActionMessage(m); }, 450) };
  }
  function moveLongPress(event) {
    const current = longPress.current;
    if (!current) return;
    if (Math.abs((event?.clientX || 0) - current.x) > 10 || Math.abs((event?.clientY || 0) - current.y) > 10) { clearTimeout(current.timer); longPress.current = null; }
  }
  function endLongPress() { if (longPress.current) { clearTimeout(longPress.current.timer); longPress.current = null; } }
  function openPanel(kind) { setShowHistory(kind === "history"); setShowPlan(kind === "plan"); setShowAppointments(kind === "appointments"); setShowSearch(false); }
  // Hidden messages leave my view only; cards for plans and appointments sit
  // in the same time order as the messages.
  const items = groupThreadItems(mergeThreadItems(rows.filter((m) => !hidden.includes(m.id)), careEvents));
  const shown = threadWindow(items, renderCap);
  // One line marks where the unread part starts, using my own read position.
  const dividerAt = newMessagesIndex(shown, thread?.my_read_seq);
  const rendered = dividerAt < 0 ? shown : [...shown.slice(0, dividerAt), { kind: "divider", id: "unread-divider", at: null }, ...shown.slice(dividerAt)];
  return <div className="pc-conversation">
    <header className={"pc-chat-header"+(searchOpen?" searching":"")}>
      {searchOpen ? <>
        <button type="button" className="pc-icon-button pc-chat-back" aria-label={tx("إغلاق البحث")} onClick={closeSearch}><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>
        <input className="pc-head-search" autoFocus value={searchQ} onChange={e=>{setSearchQ(e.target.value);setSearchAt(0);}} placeholder={tx("ابحث في المحادثة")} aria-label={tx("ابحث في المحادثة")}/>
        <span className="pc-head-search-count" dir="ltr">{searchHits.length?`${Math.min(searchAt,searchHits.length-1)+1}/${searchHits.length}`:"0/0"}</span>
        <button type="button" className="pc-icon-button" aria-label={tx("النتيجة اللي قبل")} disabled={!searchHits.length} onClick={()=>stepSearch(-1)}><svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg></button>
        <button type="button" className="pc-icon-button" aria-label={tx("النتيجة اللي بعد")} disabled={!searchHits.length} onClick={()=>stepSearch(1)}><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
      </> : <>
      <Link to="/messages" className="pc-icon-button pc-chat-back" aria-label={tx("رجوع")}><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></Link>
      <Link to={`/chat-profile/${thread?.peer_id}`} aria-label={isEn()?"Open profile":"افتح الملف الشخصي"}><ChatAvatar identityVersion={identityVersion} className="pc-chat-avatar" userId={thread?.peer_id} label={thread?.peer_label} developer={thread?.is_developer}/></Link>
      <button type="button" className="pc-star-open" aria-label={tx("الرسايل المميزة بنجمة")} onClick={()=>setStarredOpen(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></button><div className="pc-chat-person"><h1>{thread?.peer_label||tx("المحادثة")} {thread?.verified&&<VerifiedBadge developer={thread.is_developer}/>}</h1><span>{chatRoleLabel(thread,isEn)||tx("رسائل خاصة")}{peerTyping?<span className="pc-typing"> · {tx("بيكتب…")}</span>:presenceLine&&<span className="pc-last-msg"> · {presenceLine}</span>}{muted && <span className="pc-muted-chip">{tx("مكتوم")}</span>}</span></div>
      <button className="pc-icon-button" type="button" aria-label={tx("خيارات المحادثة")} aria-expanded={headMenu} onClick={()=>setHeadMenu(x=>!x)}><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg></button>
      {headMenu&&<div className="pc-head-menu" role="menu">
        <Link role="menuitem" to={`/chat-profile/${thread?.peer_id}`} onClick={()=>setHeadMenu(false)}>{tx("عرض الملف")}</Link>
        <button role="menuitem" type="button" onClick={openSearch}>{tx("بحث")}</button>
        <button role="menuitem" type="button" aria-pressed={muted} disabled={muteBusy} onClick={()=>{setHeadMenu(false);void toggleMute();}}>{muted?tx("إلغاء كتم الإشعارات"):tx("كتم الإشعارات")}</button>
        <button role="menuitem" type="button" onClick={()=>{setHeadMenu(false);setStarredOpen(true);}}>{tx("الرسايل المميزة بنجمة")}</button>
        <button role="menuitem" type="button" disabled={blockBusy} onClick={()=>{setHeadMenu(false);void toggleBlock();}}>{blockedByMe?tx("إلغاء الحظر"):tx("حظر")}</button>
        <button role="menuitem" type="button" onClick={()=>{setHeadMenu(false);setReport({kind:"user"});}}>{tx("إبلاغ")}</button>
        <button role="menuitem" type="button" onClick={()=>{setHeadMenu(false);void load();}} disabled={busy}>{tx("تحديث")}</button>
        <button role="menuitem" type="button" aria-expanded={showTools} onClick={()=>{setHeadMenu(false);setShowTools(x=>!x);}}>{tx("أدوات المحادثة")}</button>
      </div>}
      </>}
    </header>
    {showTools && <aside className="pc-chat-tools">
    {thread && <div className="pc-thread-actions">
      {["coach","doctor"].includes(thread.kind)&&<button type="button" className="pc-small" onClick={()=>{setShowAppointments(x=>!x);setShowSearch(false);setShowPlan(false);setShowHistory(false);}}>{tx("مواعيد المتابعة")}</button>}
      <button type="button" className="pc-small" onClick={()=>{setShowSearch(x=>!x);setShowAppointments(false);setShowPlan(false);setShowHistory(false);}}>{tx("بحث والمثبتة")}</button>
      {thread.kind === "coach" && <button type="button" className="pc-small" onClick={()=>{setShowHistory(x=>!x);setShowAppointments(false);setShowSearch(false);setShowPlan(false);}}>{tx("سجل خطة التمرين")}</button>}
      {thread.kind === "doctor" && <button type="button" className="pc-small" onClick={()=>{setShowPlan(x=>!x);setShowAppointments(false);setShowSearch(false);setShowHistory(false);}}>{tx("خطة التغذية")}</button>}
      <button type="button" className="pc-small" aria-pressed={muted} disabled={muteBusy} onClick={toggleMute}>{muteBusy ? "..." : muted ? tx("إلغاء كتم الإشعارات") : tx("كتم إشعارات المحادثة")}</button>
      <button type="button" className="pc-small" onClick={() => setReport({ kind: "user" })}>{tx("إبلاغ")}</button>
      <button type="button" className="pc-small" disabled={blockBusy} onClick={toggleBlock}>{blockBusy ? "..." : blockedByMe ? tx("إلغاء الحظر") : tx("حظر")}</button>
    </div>}
    <PrivacyNote />
    </aside>}
    <div className="pc-chat-scroll" ref={scrollBox} onScroll={e=>{const el=e.currentTarget;setAtBottom(el.scrollHeight-el.scrollTop-el.clientHeight<120);}}>
    {note && <p className="pc-hint" role="status">{note}</p>}
    {thread?.blocked && <p className="pc-blocked-note" role="status">{blockedByMe ? tx("حظرت المستخدم ده. الرسايل الجديدة متوقفة في الاتجاهين، والسجل القديم ظاهر للقراءة بس.") : tx("المحادثة متوقفة بسبب حظر. الرسايل القديمة ظاهرة للقراءة بس.")}</p>}
    {showHistory && thread?.kind === "coach" && <TrainingHistory key={`history-${id}`} threadId={id} writable={thread.writable} onClose={()=>{setShowHistory(false);setCareTick(x=>x+1);}}/>}
    {showAppointments && thread && <AppointmentsPanel key={`appointments-${id}`} threadId={id} writable={thread.writable} onClose={()=>{setShowAppointments(false);setCareTick(x=>x+1);}}/>}
    {showSearch && thread && <ChatSearchPins key={`search-${id}`} threadId={id} onJump={(m)=>jumpToMessage(m.id)} onClose={()=>setShowSearch(false)}/>}
    {showPlan && thread?.kind === "doctor" && <CarePlanPanel key={`plan-${id}`} threadId={id} writable={thread.writable} onClose={()=>{setShowPlan(false);setCareTick(x=>x+1);}}/>}
    {thread?.kind === "doctor" && <p className="pc-health-notice">{tx("إرشادات عامة، مش للطوارئ ولا بديل عن الكشف. صفة الحساب مش توثيق لترخيص طبي.")}</p>}
    {!online && <p className="pc-error" role="status">{tx("أنت غير متصل. الرسايل الجديدة محتاجة نت. النص اللي لسه متبعتش هيضيع لو قفلت الصفحة.")}</p>}
    <ErrorBox text={err} />
    {busy && <p className="pc-hint" role="status">{tx("بنحمّل المحادثة...")}</p>}
    {stale && <p className="pc-notif-off glass" role="status">{isEn()?"No connection. You are reading the last messages saved on this device.":"مفيش نت دلوقتي. بتقرا آخر رسائل محفوظة على الجهاز."}</p>}
    <section className="pc-messages" aria-label={tx("الرسائل")} aria-live="polite" aria-relevant="additions">
      {(more || items.length > renderCap) && <button type="button" className="pc-small" disabled={olderBusy} onClick={older}>{olderBusy ? tx("بيحمّل...") : tx("رسائل أقدم")}</button>}
      {!busy && thread && !rows.length && <p className="pc-empty">{tx("اكتب أول رسالة. متبعتش معلومات شخصية أو مستندات طبية مش ضرورية.")}</p>}
      {jumpNote && <p className="pc-hint" role="status">{jumpNote}</p>}
      {rendered.map((item,index) => {
        if (item.kind === "divider") return <div className="pc-unread-divider" key="unread-divider" role="separator"><span>{tx("رسائل جديدة")}</span></div>;
        const at = item.kind === "message" ? item.message.created_at : item.at;
        let back = index - 1;
        while (back >= 0 && rendered[back].kind === "divider") back -= 1;
        const prev = back >= 0 ? rendered[back] : null;
        const prevAt = prev ? prev.at : null;
        const newDay = index === 0 || chatDay(prevAt) !== chatDay(at);
        if (item.kind === "care") return <div className="pc-message-row pc-care-row" key={item.event.id}>
          {newDay && <div className="pc-day"><span>{chatDay(at)}</span></div>}
          <CareCard event={item.event} onOpen={() => openPanel(careCardPanel(item.event.type))} />
        </div>;
        // Several photos that arrived together read as one swipe row.
        if (item.kind === "photos") {
          const mine = item.messages[0].author_id === userId;
          return <div className="pc-message-row" key={item.messages[0].id}>
            {newDay && <div className="pc-day"><span>{chatDay(at)}</span></div>}
            <div className={`pc-photo-row ${mine?"mine":"theirs"}`} aria-label={txf("{0} صور", [item.messages.length])}>
              {item.messages.map((photo)=> <div className="pc-photo-slide" key={photo.id} ref={(el)=>{ if(el)nodes.current.set(photo.id,el); else nodes.current.delete(photo.id); }}>
                <ChatPhoto photoId={photo.photo_id} userId={userId} mine={mine}/>
              </div>)}
              <time className="pc-photo-time" dateTime={item.messages[item.messages.length-1].created_at}>{chatTime(item.messages[item.messages.length-1].created_at)}</time>
            </div>
          </div>;
        }
        const m = item.message;
        const grouped = !!prev && prev.kind !== "care" && (prev.kind === "photos" ? prev.messages[0].author_id : prev.message.author_id) === m.author_id && chatDay(prevAt) === chatDay(m.created_at);
        const quote = m.reply_to ? (rows.find((x) => x.id === m.reply_to) || quoted[m.reply_to] || null) : null;
        const chips = reactions[m.id] || [];
        return <div className="pc-message-row" key={m.id}>
        {newDay && <div className="pc-day"><span>{chatDay(m.created_at)}</span></div>}
        <article ref={(el)=>{ if(el)nodes.current.set(m.id,el); else nodes.current.delete(m.id); }} aria-label={m.author_id===userId?tx("أنت"):thread?.peer_label} className={`pc-message ${m.author_id === userId ? "mine" : "theirs"} ${grouped?"grouped":""} ${item.last?"last":""} ${openTime===m.id?"pc-time-open":""} ${highlight===m.id?"pc-message-hit":""}`}
          onPointerDown={(e)=>startLongPress(m,e)} onPointerMove={moveLongPress} onPointerUp={endLongPress} onPointerCancel={endLongPress} onPointerLeave={endLongPress}
          onClick={()=>setOpenTime((old)=>old===m.id?null:m.id)}
          tabIndex={0} onKeyDown={(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setActionMessage(m);}}}
          onContextMenu={(e)=>{e.preventDefault();setActionMessage(m);}}>
        {m.reply_to && <button type="button" className="pc-quote" onClick={()=>jumpToMessage(m.reply_to)} aria-label={tx("الرسالة المقتبسة")}>
          <b>{quote ? (quote.author_id===userId ? tx("أنت") : (thread?.peer_label||tx("الطرف التاني"))) : tx("رسالة")}</b>
          <small>{quote ? (quote.photo_id ? tx("صورة") : String(quote.body||"").slice(0,120)) : (hidden.includes(m.reply_to) ? tx("رسالة متشالة من عندك") : tx("الرسالة المقتبسة لسه مش محمّلة"))}</small>
        </button>}

        {m.voice_id?<ChatVoice voiceId={m.voice_id} userId={userId} mine={m.author_id===userId}/>:m.photo_id?<ChatPhoto photoId={m.photo_id} userId={userId} mine={m.author_id===userId}/>:<MessageText body={m.body} />}
        <div className="pc-bubble-footer"><time dateTime={m.created_at}>{chatTime(m.created_at)}{m.edited_at && <span className="pc-edited" title={stamp(m.edited_at)}> · {tx("معدّلة")}</span>}{m.author_id===userId&&<MessageTicks seq={m.seq} status={receipt}/>}</time>
        </div>
      </article>
      {chips.length>0 && <div className={"pc-reactions " + (m.author_id===userId?"mine":"theirs")}>{chips.map((chip)=><button type="button" key={chip.emoji} className={chip.mine?"mine":""} aria-pressed={!!chip.mine} aria-label={txf("{0} رد", [chip.count])} onClick={()=>react(m,chip.emoji)}>{chip.emoji}<span>{chip.count>1?chip.count:""}</span></button>)}</div>}
      </div>;
      })}
      <div ref={end} />
    </section>
    {!atBottom && <button type="button" className="pc-jump-bottom" aria-label={tx("النزول لآخر رسالة")} onClick={()=>{end.current?.scrollIntoView({block:"end",behavior:"smooth"});setAtBottom(true);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>}
    {thread && !thread.writable && !thread.blocked && <p className="pc-error" role="status">{tx("المحادثة للقراءة بس: المتابعة أو الصفة اتغيّرت. الرسايل القديمة لسه ظاهرة للطرفين.")}</p>}
    </div>
    {CHAT_VOICE_ENABLED && thread?.writable && rec && <VoiceRecorderBar startedAt={rec.startedAt} locked={rec.locked} cancelArmed={rec.cancel} onStop={stopVoice} onCancel={dropVoice} onLock={lockVoice} en={isEn()}/>}
    {thread?.writable && <div className="pc-composer-dock">{replyTo && <div className="pc-reply-strip" role="status"><span><b>{replyTo.author_id===userId?tx("أنت"):(thread?.peer_label||tx("الطرف التاني"))}</b><small>{replyTo.voice_id?tx("فويس نوت"):replyTo.photo_id?tx("صورة"):String(replyTo.body||"").slice(0,120)}</small></span><button type="button" className="pc-reply-cancel" aria-label={tx("إلغاء الرد")} onClick={()=>setReplyTo(null)}>✕</button></div>}<form className="pc-compose" onSubmit={send}>
      <div className="pc-pill pc-input-wrap">
      <button type="button" className="pc-pill-btn" aria-label={tx("ايموجي")} aria-expanded={emojiOpen} onClick={()=>{setEmojiOpen(x=>!x);setAttachOpen(false);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="9.5" r=".9" fill="currentColor"/><circle cx="15" cy="9.5" r=".9" fill="currentColor"/></svg></button>
      <button type="button" className="pc-pill-btn" aria-label={tx("أرفق")} aria-expanded={attachOpen} onClick={()=>{setAttachOpen(x=>!x);setEmojiOpen(false);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 11.5 12 19.5a4.5 4.5 0 0 1-6.4-6.4l8-8a3 3 0 0 1 4.3 4.3l-8 8a1.5 1.5 0 0 1-2.1-2.1l7-7"/></svg></button>{draft.trim()?<button className="pc-send" type="submit" aria-label={sending?tx("بيتأكد الإرسال..."):pending.current&&sendErr?tx("إعادة المحاولة"):tx("إرسال")} disabled={sending || !online}>{sending?<span className="pc-send-wait">···</span>:<svg viewBox="0 0 24 24"><path d="m21 3-7.5 18-3.8-7.7L2 9.5 21 3Z"/><path d="m21 3-11.3 10.3"/></svg>}</button>:!CHAT_VOICE_ENABLED?null:rec?<button type="button" className={"pc-send pc-mic"+(rec.cancel?" armed":"")+(rec.locked?" locked":"")} aria-label={isEn()?"Recording, slide left to cancel":"بيسجل، اسحب لليسار للإلغاء"} onPointerMove={voiceMove} onPointerUp={voiceUp} onPointerCancel={voiceUp}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>:!voice?<button type="button" className="pc-send pc-mic" title={isEn()?"Hold to record":"اضغط مطوّل وسجّل"} aria-label={isEn()?"Hold to record a voice note":"اضغط مطوّل وسجّل فويس نوت"} disabled={voiceBusy||sending||!online} onPointerDown={voiceDown} onPointerUp={voiceUp} onPointerCancel={voiceUp}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>:null}<label className="pc-visually-hidden" htmlFor="private-chat-draft">{tx("رسالتك")}</label><textarea id="private-chat-draft" rows={1} maxLength={CHAT_MAX_LENGTH} value={draft} disabled={sending} onChange={(e) => { setDraft(e.target.value); setSendErr(""); typing.current?.notify();e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,130)+"px"; }} placeholder={tx("اكتب رسالة...")} />
      {draft.length>1800&&<small className="pc-char-count">{draft.length}/{CHAT_MAX_LENGTH}</small>}
      </div>
    </form><ErrorBox text={sendErr}/><ErrorBox text={photoError}/><ErrorBox text={voiceErr}/></div>}
    {attachOpen&&<div className="pc-sheet-backdrop" onClick={()=>setAttachOpen(false)}><section className="pc-attach-sheet" role="dialog" aria-modal="true" aria-label={tx("أرفق")} onClick={e=>e.stopPropagation()}>
      <div className="pc-sheet-grip" aria-hidden="true"/>
      <div className="pc-attach-grid">
        <label className="pc-attach-item"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusy||sending||!online} onChange={e=>{setAttachOpen(false);void pickPhoto(e);}}/><span className="pc-attach-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/></svg></span>{tx("صورة")}</label>
        <label className="pc-attach-item"><input type="file" accept="image/*" capture="environment" disabled={photoBusy||sending||!online} onChange={e=>{setAttachOpen(false);void pickPhoto(e);}}/><span className="pc-attach-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg></span>{tx("كاميرا")}</label>
      </div>
      <p className="pc-sheet-note">{tx("الصورة بتتبعت من نفس جهازك، والسيرفر بيشيل نسخته بعد ما الطرف التاني يستلمها. مش E2EE.")}</p>
    </section></div>}
    {emojiOpen&&<div className="pc-sheet-backdrop" onClick={()=>setEmojiOpen(false)}><section className="pc-emoji-sheet" role="dialog" aria-modal="true" aria-label={tx("ايموجي")} onClick={e=>e.stopPropagation()}>
      <div className="pc-sheet-grip" aria-hidden="true"/>
      <div className="pc-emoji-tabs">{EMOJI_TABS.map(tab=><button key={tab.id} type="button" className={emojiTab===tab.id?"active":""} aria-pressed={emojiTab===tab.id} onClick={()=>setEmojiTab(tab.id)}>{tab.label}</button>)}</div>
      <div className="pc-emoji-grid">{EMOJI_TABS.find(t=>t.id===emojiTab).items.map((em,i)=><button key={`${em}-${i}`} type="button" onClick={()=>setDraft(d=>d+em)}>{em}</button>)}</div>
    </section></div>}
    {starredOpen&&<div className="pc-edit-backdrop"><section className="pc-edit-dialog pc-starred-dialog" role="dialog" aria-modal="true" aria-label={tx("الرسايل المميزة بنجمة")}>
      <header className="pc-forward-head"><h2>{tx("الرسايل المميزة بنجمة")}</h2>
        <button type="button" className="pc-forward-close" aria-label={isEn()?"Close":"إغلاق"} onClick={()=>setStarredOpen(false)}>✕</button></header>
      {!starredRows.length&&<p className="pc-forward-empty">{tx("لسه مفيش رسايل مميزة بنجمة.")}</p>}
      <div className="pc-forward-list">
        {starredRows.map((r)=><div key={r.message_id} className="pc-starred-row">
          <span className="pc-starred-body">{r.body||(r.voice_id?tx("فويس نوت"):tx("صورة"))}</span>
          <time dir="ltr">{new Date(r.created_at).toLocaleString(isEn()?"en-GB":appLocale(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</time>
          <button type="button" className="pc-starred-remove" aria-label={tx("شيل النجمة")} onClick={()=>{void starChatMessage(r.message_id,false);setStarredRows(old=>old.filter(x=>x.message_id!==r.message_id));}}>✕</button>
        </div>)}
      </div>
    </section></div>}
    {forwarding&&<div className="pc-edit-backdrop"><section className="pc-edit-dialog pc-forward-dialog" role="dialog" aria-modal="true" aria-label={tx("إعادة توجيه الرسالة")}>
      <header className="pc-forward-head">
        <h2>{tx("إعادة توجيه الرسالة")}</h2>
        <button type="button" className="pc-forward-close" aria-label={isEn()?"Cancel":"إلغاء"} disabled={forwardBusy} onClick={()=>{setForwarding(null);setForwardErr("");}}>✕</button>
      </header>
      <p className="pc-action-preview">{forwarding.body}</p>
      <label className="pc-forward-search">
        <span className="pc-visually-hidden">{isEn()?"Search chats":"ابحث في المحادثات"}</span>
        <input type="search" value={forwardQuery} onChange={e=>setForwardQuery(e.target.value)} placeholder={isEn()?"Search chats":"ابحث في المحادثات"}/>
      </label>
      {forwardErr&&<p className="pc-error" role="alert">{forwardErr}</p>}
      {!forwardRows.length&&!forwardErr&&<p className="pc-forward-empty">{tx("بتجيب محادثاتك…")}</p>}
      {!!forwardRows.length&&!shownForwardRows.length&&<p className="pc-forward-empty">{isEn()?"No chat matches that name.":"مفيش محادثة بالاسم ده."}</p>}
      <div className="pc-forward-list">
        {shownForwardRows.map((r)=><button type="button" key={r.id} disabled={forwardBusy} onClick={()=>doForward(r)}>
          <ChatAvatar identityVersion={identityVersion} className="pc-avatar" userId={r.peer_id} label={r.peer_label} developer={r.is_developer}/>
          <span className="pc-forward-name">{r.peer_label||tx("محادثة")}{r.verified&&<VerifiedBadge developer={r.is_developer}/>}</span>
          <small>{chatRoleLabel(r,isEn)||""}</small>
        </button>)}
      </div>
    </section></div>}
    {photo&&<div className="pc-edit-backdrop"><section className="pc-edit-dialog photo-preview" role="dialog" aria-modal="true" aria-label={isEn()?"Send photo":"إرسال صورة"}><h2>{isEn()?"Send a photo":"إرسال صورة"}</h2><img src={photo.url} alt={isEn()?"Photo preview":"معاينة الصورة"}/><p>{isEn()?"The recipient saves it on one device. The server copy is deleted after that device confirms saving, or expires after 7 days. Clearing app data or reinstalling can lose your copy. This is not E2EE.":"الطرف التاني بيحفظها على جهاز واحد. نسخة السيرفر بتتمسح بعد تأكيد الحفظ أو بتنتهي بعد 7 أيام. مسح بيانات التطبيق أو تثبيته من جديد ممكن يضيّع نسختك. ده مش E2EE."}</p>{thread?.kind==='doctor'&&<p className="pc-error">{isEn()?"Avoid faces, IDs, prescriptions and medical records unless necessary. This is not a medical-record service or emergency care.":"متبعتش وشوش أو بطايق أو وصفات وتقارير طبية إلا لو ضروري. دي مش خدمة حفظ سجلات طبية ولا للطوارئ."}</p>}<label className="pc-check"><input type="checkbox" checked={photoAgree} disabled={photoBusy} onChange={e=>setPhotoAgree(e.target.checked)}/>{isEn()?"I reviewed this photo and agree to share it with this person.":"راجعت الصورة وموافق أشاركها مع الشخص ده."}</label><ErrorBox text={photoError}/><div className="pc-edit-buttons"><button className="btn btn-primary" disabled={photoBusy||!photoAgree||!online} onClick={deliverPhoto}>{photoBusy?'…':isEn()?'Send photo':'إرسال الصورة'}</button><button className="pc-small" disabled={photoBusy} onClick={()=>{URL.revokeObjectURL(photo.url);setPhoto(null);setPhotoError("");}}>{isEn()?'Cancel':'إلغاء'}</button></div></section></div>}
    {actionMessage&&<div className="pc-actions-backdrop" onClick={e=>{if(e.target===e.currentTarget)setActionMessage(null);}}><section className="pc-actions-sheet" role="dialog" aria-modal="true" aria-label={tx("خيارات الرسالة")} onKeyDown={e=>{if(e.key==='Escape')setActionMessage(null);if(e.key==='Tab'){const ns=[...e.currentTarget.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===ns[0]){e.preventDefault();ns.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===ns.at(-1)){e.preventDefault();ns[0]?.focus();}}}}><span className="pc-sheet-handle"/><h2>{tx("خيارات الرسالة")}</h2><p className="pc-action-preview">{actionMessage.body}</p>
          {actionMessage.author_id === userId && !actionMessage.photo_id && thread?.writable && <button type="button" disabled={!online || editBusy} onClick={()=>{setActionMessage(null);setEditing(actionMessage);setEditText(actionMessage.body);setEditErr("");setNote("");}}>{tx("تعديل الرسالة")}</button>}
          {!actionMessage.photo_id && <button type="button" onClick={()=>copyMessage(actionMessage)}>{tx("انسخ النص")}</button>}
          <div className="pc-react-bar" role="group" aria-label={tx("رد سريع")}>{CHAT_REACTIONS.map((emoji)=><button type="button" key={emoji} aria-label={emoji} onClick={()=>{const target=actionMessage;setActionMessage(null);react(target,emoji);}}>{emoji}</button>)}</div>
          {thread?.writable && <button type="button" onClick={()=>{const target=actionMessage;setActionMessage(null);setReplyTo(target);setNote("");}}>{tx("رد على الرسالة دي")}</button>}
          <button type="button" onClick={()=>hideForMe(actionMessage)}>{tx("احذفها من عندي")}</button>
          {!actionMessage.photo_id && !actionMessage.voice_id && <button type="button" onClick={()=>openForward(actionMessage)}>{tx("إعادة توجيه")}</button>}
          <button type="button" onClick={()=>{const target=actionMessage;setActionMessage(null);void toggleStar(target);}}>{starred.has(actionMessage.id)?tx("شيل النجمة"):tx("تمييز بنجمة")}</button>
          <div className="pc-msg-info" role="group" aria-label={tx("معلومات الرسالة")}>
            <span>{tx("اتبعتت")} <time dir="ltr">{new Date(actionMessage.created_at).toLocaleString(isEn()?"en-GB":appLocale(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</time></span>
            {actionMessage.edited_at&&<span>{tx("اتعدلت")} <time dir="ltr">{new Date(actionMessage.edited_at).toLocaleString(isEn()?"en-GB":appLocale(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</time></span>}
            <span>{actionMessage.author_id===userId?tx(receipt==="read"?"الطرف التاني قراها":"اتبعتت، لسه مقروتش"):tx("واصلة عندك")}</span>
          </div>
          {actionMessage.author_id === userId && (confirmDelete === actionMessage.id
            ? <div className="pc-role-editor"><p>{tx("تأكيد حذف الرسالة للطرفين؟ مش هترجع تاني عند حد.")}</p><button type="button" disabled={deleteBusy} onClick={()=>deleteForAll(actionMessage)}>{tx("تأكيد")}</button><button type="button" onClick={()=>setConfirmDelete(null)}>{tx("إلغاء")}</button></div>
            : <button type="button" disabled={!online || deleteBusy} onClick={()=>setConfirmDelete(actionMessage.id)}>{tx("احذفها للطرفين")}</button>)}
          <button type="button" disabled={pinBusy} onClick={async()=>{if(pinBusy)return;setActionMessage(null);setPinBusy(true);try{await chatToolsRpc("care_chat_pin",{p_thread:id,p_message:actionMessage.id,p_pin:true});if(live.current)setNote(tx("اتثبتت عندك بس. افتح بحث والمثبتة عشان ترجع لها."));}catch{if(live.current)setNote(tx("التثبيت متعملش. محتاج تفعيل السيرفر، والحد 30 رسالة للمحادثة."));}finally{if(live.current)setPinBusy(false);}}}>{tx("ثبّت عندي")}</button>
          {actionMessage.author_id !== userId && <button type="button" onClick={() => {setActionMessage(null);setReport({ kind: "message", message: actionMessage });}}>{tx("إبلاغ")}</button>}
        <button type="button" autoFocus className="pc-action-cancel" onClick={()=>setActionMessage(null)}>{tx("إلغاء")}</button></section></div>}
    {editing && <div className="pc-edit-backdrop"><section className="pc-edit-dialog glass" role="dialog" aria-modal="true" aria-labelledby="pc-edit-title" onKeyDown={e=>{if(e.key==="Escape"&&!editBusy)setEditing(null);if(e.key==="Tab"){const nodes=[...e.currentTarget.querySelectorAll("button:not(:disabled),textarea:not(:disabled)")];const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}}>
      <h2 id="pc-edit-title">{tx("تعديل الرسالة")}</h2><p className="pc-hint">{tx("التعديل هيظهر للطرفين بعلامة معدّلة. أي بلاغ اتبعت قبل التعديل بيحتفظ بالنص وقت البلاغ.")}</p>
      <form onSubmit={saveEdit}><label htmlFor="pc-edit-text">{tx("نص الرسالة")}</label><textarea autoFocus id="pc-edit-text" rows={5} maxLength={CHAT_MAX_LENGTH} value={editText} disabled={editBusy} onChange={e=>{setEditText(e.target.value);setEditErr("");}}/><small>{editText.length} / {CHAT_MAX_LENGTH}</small><ErrorBox text={editErr}/><div className="pc-edit-buttons"><button className="btn btn-primary" disabled={editBusy||!online||!thread?.writable||!editText.trim()} type="submit">{editBusy?tx("بنحفظ..."):tx("حفظ التعديل")}</button><button className="pc-small" disabled={editBusy} type="button" onClick={()=>setEditing(null)}>{tx("إلغاء")}</button></div></form>
    </section></div>}
    {report?.message?.photo_id&&<PhotoReportDialog photoId={report.message.photo_id} userId={userId} onClose={()=>setReport(null)}/>}
    {report && !report.message?.photo_id && thread && <ReportDialog
      title={report.kind === "user" ? txf(`إبلاغ عن {0}`, [thread.peer_label]) : tx("إبلاغ عن رسالة")}
      hint={report.kind === "user" ? tx("البلاغ بيوصل لصاحب التطبيق. لو عاوز توقف الرسايل فورًا، استخدم زرار الحظر كمان.") : tx("نص الرسالة دي هيتبعت مع البلاغ لصاحب التطبيق للمراجعة.")}
      onClose={() => setReport(null)}
      submit={(reason, details) => report.kind === "user"
        ? reportContent({ targetType: "chat_user", reason, targetUserId: thread.peer_id, conversationId: id, details })
        : reportContent({ targetType: "chat_message", reason, messageId: report.message.id, conversationId: id, details })} />}
  </div>;}

function ChatSession({ userId }) {
  const { threadId } = useParams(); const [boot, setBoot] = useState(null); const [err, setErr] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => { let active = true; setBoot(null); setErr(""); chatBootstrap().then((b) => { if (active) setBoot(b); }).catch((e) => { if (active) setErr(chatError(e)); }); return () => { active = false; }; }, [userId, reload]);
  return <div className="pc-page" dir={isEn()?"ltr":"rtl"}>
    {err ? <><ErrorBox text={err} /><button type="button" className="pc-small" onClick={() => setReload((n) => n + 1)}>{tx("جرّب تاني")}</button><Link to="/profile" className="pc-small">{tx("حسابي")}</Link></> : !boot ? <p role="status" className="pc-hint">{tx("بنجهّز الرسائل...")}</p> : !boot.consent ? <Consent onAccept={() => setReload((n) => n + 1)} /> : threadId ? <Thread key={threadId} id={threadId} userId={userId} /> : <Inbox role={boot.role} />}
  </div>;
}
const CHAT_VOICE_ENABLED = import.meta.env.VITE_CHAT_VOICE === "true";
const EMOJI_TABS = [
  { id: "faces", label: "وجوه", items: ["😀","😄","😁","😊","🙂","😉","😍","🥰","😘","😎","🤩","🤔","😅","😂","🤣","😢","😭","😡","😴","🤗","😮","🙃","😇","🤝"] },
  { id: "hands", label: "إيدين", items: ["👍","👎","👏","🙏","💪","🤙","✌️","👌","🤞","👋","🫶","🤲","☝️","✋","🖐️","🤜","🤛","👊"] },
  { id: "things", label: "رموز", items: ["🔥","💯","✅","❌","⭐","🎯","🏋️","🏃","🥗","💧","🍎","🥇","⏰","📅","❤️","🧡","💚","💙","🎉","🚀","☀️","🌙"] },
];
export default function PrivateChat() {
  const { user } = useAuth();
  if(REVIEW_BACKEND_GATED)return <p role="status" style={{padding:20}}>{reviewBackendMessage(document.documentElement.lang)}</p>;
  // Account changes remount all state: no old drafts/messages can flash for another user.
  return user ? <ChatSession key={user.id} userId={user.id} /> : null;
}

import "./conversation.css";
import Skeleton from '../../components/Skeleton';
