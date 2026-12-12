import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const THREAD = '11111111-1111-4111-8111-111111111111';
const PEER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OTHER = '22222222-2222-4222-8222-222222222222';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 86400 })}.sig`;
const at = (min) => new Date(Date.now() - min * 60000).toISOString();

const msg = (id, seq, author, body, min, extra = {}) => ({ id, seq, conversation_id: THREAD, author_id: author, body, created_at: at(min), edited_at: null, revision: 0, photo_id: null, reply_to: null, ...extra });
const MESSAGES = [
  msg('m0000000-0000-4000-8000-000000000001', 1, USER, 'صباح الخير يا دكتورة، عايزة أراجع خطة الأكل قبل الأسبوع الجديد.', 240),
  msg('m0000000-0000-4000-8000-000000000002', 2, PEER, 'أهلاً بيكي. ابعتلي آخر أسبوع من التسجيل وأنا أظبط الكميات.', 238),
  msg('m0000000-0000-4000-8000-000000000003', 3, USER, 'تمام، دي آخر خمس أيام. الفطار ثابت والعشا بيتأخر.', 236, { reply_to: 'm0000000-0000-4000-8000-000000000001' }),
  msg('m0000000-0000-4000-8000-000000000004', 4, PEER, 'شكراً. البروتين قليل شوية، هنرفعه 20 جرام ونشيل سناك المساء.', 230),
  msg('m0000000-0000-4000-8000-000000000005', 5, PEER, 'دي نسخة الخطة الجديدة، راجعيها وقولي رأيك.', 228),
  msg('m0000000-0000-4000-8000-000000000006', 6, USER, 'شكراً جزيلاً', 200),
  msg('m0000000-0000-4000-8000-000000000007', 7, PEER, 'أي وقت. متنسيش المية.', 199),
];
const PHOTO_MESSAGES = [
  msg('p0000000-0000-4000-8000-000000000001', 11, PEER, 'صورة', 60, { photo_id: 'photo-1' }),
  msg('p0000000-0000-4000-8000-000000000002', 12, PEER, 'صورة', 59, { photo_id: 'photo-2' }),
  msg('p0000000-0000-4000-8000-000000000003', 13, PEER, 'صورة', 58, { photo_id: 'photo-3' }),
  msg('p0000000-0000-4000-8000-000000000004', 14, USER, 'وصلوا، شكراً.', 50),
];
const THREAD_ROW = { id: THREAD, kind: 'doctor', peer_id: PEER, peer_label: 'د. سارة عبد الرحمن', last_message_at: at(199), unread: 2, writable: true, blocked: false, preview: 'أي وقت. متنسيش المية.', verified: true, is_developer: false };
const INBOX = [
  THREAD_ROW,
  { id: OTHER, kind: 'coach', peer_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', peer_label: 'كابتن أحمد فتحي', last_message_at: at(400), unread: 0, writable: true, blocked: false, preview: 'التمرين بكرة الساعة 6، متتأخرش.', verified: true, is_developer: false },
  { id: '33333333-3333-4333-8333-333333333333', kind: 'direct', peer_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', peer_label: 'منة إبراهيم', last_message_at: at(1500), unread: 0, writable: true, blocked: false, preview: 'ممكن نبعت التمرين لبعض؟', verified: false, is_developer: false },
];

const CHIPS = [{ emoji: '👍', count: 2, mine: true }, { emoji: '❤️', count: 1, mine: false }];
let state = { emptyInbox: false, terms: false };
const RPC = {
  chat_bootstrap_v2: () => ({ consent: !state.terms, owner: false, role: 'user' }),
  chat_inbox_v3: (body) => (body && body.p_only ? [THREAD_ROW] : (state.emptyInbox ? [] : INBOX)),
  chat_contacts_v3: [],
  chat_mute_list_v1: [OTHER],
  chat_hide_list_v1: [],
  chat_reactions_list_v1: [{ message_id: 'm0000000-0000-4000-8000-000000000004', chips: CHIPS }],
  chat_mark_read: null,
  care_plan_list: { can_author: false, is_client: true, selected_id: null, versions: [{ id: 'plan-1', version: 2, created_at: at(229), title: 'خطة الأسبوع الثاني', note: '', change_note: 'رفع البروتين 20 جرام', meals: [] }] },
  care_training_list: { can_author: false, is_client: true, versions: [] },
  care_appointments_list: { is_professional: false, slots: [], appointments: [{ id: 'appt-1', created_at: at(226), starts_at: new Date(Date.now() + 172800000).toISOString(), status: 'pending', minutes: 30, note: '' }] },
  professional_directory_v2: [{ user_id: PEER, name: 'د. سارة عبد الرحمن', kind: 'doctor', bio: 'دكتور تغذية إكلينيكي، متابعة أسبوعية وخطط أكل مصرية.', verified: true, ready: true, request_status: null }, { user_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', name: 'كابتن أحمد فتحي', kind: 'coach', bio: 'تدريب قوة وبرامج للمبتدئين، 8 سنين خبرة في الجيم.', verified: true, ready: true, request_status: null }],
};
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };

mkdirSync('/downloads/shots', { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 2 });
await page.setRequestInterception(true);
let photoRun = false;
page.on('request', (req) => {
  const url = req.url();
  if (!/supabase\.co/.test(url)) return req.continue();
  if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers: cors, body: '' });
  const m = url.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/);
  if (m) {
    let body = {};
    try { body = JSON.parse(req.postData() || '{}'); } catch {}
    const value = RPC[m[1]];
    const payload = typeof value === 'function' ? value(body) : (value === undefined ? null : value);
    return req.respond({ status: 200, headers: cors, body: JSON.stringify(payload) });
  }
  if (/\/rest\/v1\/chat_messages/.test(url)) return req.respond({ status: 200, headers: cors, body: JSON.stringify((photoRun ? PHOTO_MESSAGES : MESSAGES).slice().reverse()) });
  if (/\/auth\/v1\/user/.test(url)) return req.respond({ status: 200, headers: cors, body: JSON.stringify({ id: USER, email: 'kareem@example.test', aud: 'authenticated' }) });
  return req.respond({ status: 200, headers: cors, body: '[]' });
});

const session = { access_token: jwt, token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: 'refresh', user: { id: USER, aud: 'authenticated', role: 'authenticated', email: 'kareem@example.test', created_at: at(100000), app_metadata: {}, user_metadata: {} } };
// A 4x4 warm-grey square stands in for a chat photo so the row renders real pixels.
const PHOTO_FILES = ['/downloads/shots/r1.jpg', '/downloads/shots/r2.jpg', '/downloads/shots/p3.jpg'];
const PHOTO_B64 = PHOTO_FILES.map((f) => readFileSync(f).toString('base64'));

await page.goto('http://localhost:4173/auth/login', { waitUntil: 'domcontentloaded' });
await page.evaluate(async (s, user, pngB64) => {
  localStorage.setItem('sb-demo-auth-token', JSON.stringify(s));
  localStorage.setItem('gymak_onboarded_v1', '1');
  localStorage.setItem('gymak_notif_ask_v1', JSON.stringify({ n: 2, done: true, at: Date.now() }));
  const blobs = pngB64.map((b64) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }));
  await new Promise((res, rej) => {
    const r = indexedDB.open('gymak_chat_photos_v1', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('photos', 'readwrite');
      const st = tx.objectStore('photos');
      ['photo-1', 'photo-2', 'photo-3'].forEach((p, i) => st.put({ id: `${user}:${p}`, blob: blobs[i], savedAt: Date.now() }));
      tx.oncomplete = () => { db.close(); res(); };
      tx.onerror = () => rej(tx.error);
    };
    r.onerror = () => rej(r.error);
  });
}, session, USER, PHOTO_B64);

const shot = async (name, path, opts = {}) => {
  photoRun = !!opts.photos;
  state = { emptyInbox: !!opts.empty, terms: !!opts.terms };
  await page.goto('http://localhost:4173' + path, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, opts.wait || 4500));
  await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/بعدين|مش دلوقتي|Later|Not now|Skip|إلغاء/.test(b.textContent || '')) b.click(); });
  await new Promise((r) => setTimeout(r, 400));
  await page.evaluate((light) => { document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark'); }, !!opts.light);
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `/downloads/shots/${name}.png` });
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300));
  console.log(`== ${name}: ${text}`);
};

await shot('01-inbox', '/messages');
await shot('02-inbox-light', '/messages', { light: true });
await shot('03-thread-reply', `/messages/${THREAD}`);
await shot('04-thread-photos', `/messages/${THREAD}`, { photos: true });
await shot('05-thread-light', `/messages/${THREAD}`, { light: true });
await shot('06-chat-profile', '/chat-profile');
await shot('07-professionals', '/professionals');
await shot('08-inbox-empty', '/messages', { empty: true });
await shot('09-terms-gate', `/messages/${THREAD}`, { terms: true });
photoRun = false;
await browser.close();
