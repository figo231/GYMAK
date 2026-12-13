// @vitest-environment node
// 0077 on top of the real 0024/0025/0027/0033/0037/0046 chain, on an embedded
// PostgreSQL engine. No production access.
import { beforeAll, beforeEach, afterAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const sql = (name) => readFileSync(`supabase/migrations/${name}`, "utf8");
const CHAIN = [
  "0024_private_chat.sql",
  "0025_suggested_professionals.sql",
  "0027_ugc_terms_moderation.sql",
  "0033_care_plans.sql",
  "0037_chat_message_edits.sql",
  "0038_chat_identity_requests.sql",
  "0039_chat_profiles_receipts.sql",
  "0041_chat_discovery.sql",
  "0046_chat_push_queue.sql",
  "0053_chat_username_search.sql",
];
const TOOLS = "0077_chat_thread_tools.sql";
const REACTIONS = "0078_chat_reactions.sql";
const INBOX = "0079_chat_inbox_peer_role.sql";
const INBOX5 = "0080_chat_inbox_read_seq.sql";
const DELETE_ALL = "0081_chat_delete_for_all.sql";
const SEARCH = "0082_chat_search_mine.sql";
const REQUESTS = "0083_chat_message_requests.sql";
const V1 = "2026-11-22-v1", V2 = "2026-11-23-tou-v1";

let db;
const ids = Object.fromEntries(
  ["owner", "sender", "client", "doctor", "coach", "stranger"].map((n, i) => [n, `00000000-0000-0000-0000-${String(i + 1).padStart(12, "0")}`])
);
const nonce = (n) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const baseline = `
create schema public; create schema auth;
grant usage on schema public,auth to authenticated,anon,service_role;
create table auth.users(id uuid primary key,email text,created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,name text,username text,gender text,member_since date default current_date);
create table public.admin_users(user_id uuid primary key references auth.users(id),role text);
create table public.coach_grants(email text primary key,granted_by uuid references auth.users(id),created_at timestamptz default now());
create table public.coach_links(id uuid primary key default gen_random_uuid(),coach_id uuid references auth.users(id) on delete cascade,trainee_id uuid references auth.users(id) on delete cascade,status text);
create table public.feedback(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id) on delete cascade,message text,admin_reply text);
create table public.push_tokens(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,device_id text not null unique,platform text not null default 'android',app_version text,token text not null,language text,timezone text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),last_seen timestamptz not null default now(),is_active boolean not null default true);
alter table public.coach_grants enable row level security;
create function public.is_coach(uid uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.coach_grants g join auth.users u on lower(u.email)=g.email where u.id=uid)$$;
grant select on public.profiles,public.admin_users to authenticated;
grant all on public.coach_grants to authenticated;
`;

async function actor(id, fn, role = "authenticated") {
  await db.exec(`begin; set local role ${role};`);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [id || ""]);
    await db.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: id, email: Object.entries(ids).find(([, v]) => v === id)?.[0] + "@test.invalid" })]);
    const result = await fn();
    await db.exec("commit");
    return result;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

const query = async (statement, args = []) => (await db.query(statement, args)).rows;

const rpc = (user, name, args = []) =>
  actor(ids[user], async () => {
    const call = `public.${name}(${args.map((_, i) => "$" + (i + 1)).join(",")})`;
    const setof = name === "chat_send_v3" || name === "chat_send_v2";
    const text = setof ? `select to_jsonb(x) result from ${call} x` : `select ${call} result`;
    return (await query(text, args))[0]?.result;
  });

async function startConversation(kind = "doctor") {
  return rpc("client", "chat_start_v2", [ids[kind], kind]);
}
async function send(user, thread, body, n, reply = null) {
  return rpc(user, "chat_send_v3", [thread, body, nonce(n), reply]);
}
const claim = async () => (await query("select chat_push_claim_v1() p"))[0].p;

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role authenticated; create role anon; create role service_role bypassrls;");
});
afterAll(async () => { await db?.close(); });

beforeEach(async () => {
  await db.exec("drop schema if exists public cascade; drop schema if exists auth cascade;" + baseline);
  for (const [name, id] of Object.entries(ids)) await db.query("insert into auth.users(id,email) values($1,$2)", [id, name + "@test.invalid"]);
  for (const [name, id] of Object.entries(ids)) await db.query("insert into public.profiles(id,name,username) values($1,$2,$3)", [id, name, "u_" + name]);
  await db.query("insert into public.admin_users values($1,'super_admin'),($2,'sender')", [ids.owner, ids.sender]);
  await db.query("insert into public.coach_grants(email,granted_by) values('coach@test.invalid',$1)", [ids.owner]);
  await db.query("insert into public.coach_links(coach_id,trainee_id,status) values($1,$2,'active')", [ids.coach, ids.client]);
  await db.exec(sql(CHAIN[0]));
  await rpc("owner", "chat_set_user_role", [ids.doctor, "doctor"]);
  for (const name of ["client", "doctor", "coach", "owner", "sender", "stranger"]) await rpc(name, "chat_accept_terms", [V1]);
  for (const name of CHAIN.slice(1)) await db.exec(sql(name));
  await db.exec("update apk18_rollout_control set chat_writes=true");
  for (const name of ["client", "doctor", "coach", "owner", "sender", "stranger"]) await rpc(name, "chat_accept_terms_v2", [V2]);
  await db.exec(sql(TOOLS));
  await db.exec(sql(REACTIONS));
  await db.exec(sql(INBOX));
  await db.exec(sql(INBOX5));
  await db.exec(sql(DELETE_ALL));
  await db.exec(sql(SEARCH));
  await db.exec(sql(REQUESTS));
});

describe("reply-quote on an embedded PostgreSQL engine", () => {
  it("stores the quoted message and returns it with the new row", async () => {
    const thread = await startConversation();
    const first = await send("client", thread, "أول رسالة", 1);
    const reply = await send("doctor", thread, "رد على الأولى", 2, first.id);
    expect(reply.reply_to).toBe(first.id);
    expect(reply.body).toBe("رد على الأولى");
    const stored = await query("select reply_to from public.chat_messages where id=$1", [reply.id]);
    expect(stored[0].reply_to).toBe(first.id);
    // A plain send still stores no quote.
    expect((await send("client", thread, "من غير رد", 3)).reply_to).toBeNull();
  });

  it("leaves the quoted message untouched and adds no extra row", async () => {
    const thread = await startConversation();
    const first = await send("client", thread, "الأصل", 1);
    const before = await query("select count(*)::int n from public.chat_messages where conversation_id=$1", [thread]);
    await send("doctor", thread, "اقتباس", 2, first.id);
    const after = await query("select count(*)::int n from public.chat_messages where conversation_id=$1", [thread]);
    expect(after[0].n).toBe(before[0].n + 1);
    const original = await query("select body,edited_at,revision from public.chat_messages where id=$1", [first.id]);
    expect(original[0]).toEqual({ body: "الأصل", edited_at: null, revision: 0 });
  });

  it("refuses a quote that points outside this conversation", async () => {
    const one = await startConversation("doctor");
    const two = await startConversation("coach");
    const elsewhere = await send("client", two, "في محادثة تانية", 1);
    await expect(send("doctor", one, "اقتباس غلط", 2, elsewhere.id)).rejects.toThrow(/invalid_reply_target/);
  });

  it("reuses the client nonce for the same text and quote, and refuses a changed quote", async () => {
    const thread = await startConversation();
    const first = await send("client", thread, "واحد", 1);
    const second = await send("client", thread, "اتنين", 2);
    const reply = await send("doctor", thread, "نفس النص", 3, first.id);
    const retry = await send("doctor", thread, "نفس النص", 3, first.id);
    expect(retry.id).toBe(reply.id);
    await expect(send("doctor", thread, "نفس النص", 3, second.id)).rejects.toThrow(/idempotency_conflict/);
  });

  it("keeps the older three-argument send working for an installed APK", async () => {
    const thread = await startConversation();
    const row = await rpc("client", "chat_send_v2", [thread, "من نسخة قديمة", nonce(9)]);
    expect(row.body).toBe("من نسخة قديمة");
    expect(row.reply_to).toBeNull();
  });

  it("keeps the reply visible to both participants and to nobody else", async () => {
    const thread = await startConversation();
    const first = await send("client", thread, "سؤال", 1);
    await send("doctor", thread, "جواب", 2, first.id);
    const seen = await actor(ids.client, async () => (await query("select reply_to from public.chat_messages where conversation_id=$1 order by seq", [thread])).map((r) => r.reply_to));
    expect(seen).toEqual([null, first.id]);
    await expect(actor(ids.stranger, async () => query("select reply_to from public.chat_messages where conversation_id=$1", [thread]))).resolves.toEqual([]);
  });
});

describe("per-conversation mute", () => {
  it("stores one row per account and conversation, and clears it again", async () => {
    const thread = await startConversation();
    expect(await rpc("doctor", "chat_mute_set_v1", [thread, true])).toBe(true);
    expect(await rpc("doctor", "chat_mute_list_v1")).toEqual([thread]);
    // The other participant is not muted by this.
    expect(await rpc("client", "chat_mute_list_v1")).toEqual([]);
    expect(await rpc("doctor", "chat_mute_set_v1", [thread, true])).toBe(true);
    expect((await query("select count(*)::int n from public.chat_thread_mutes")).at(0).n).toBe(1);
    expect(await rpc("doctor", "chat_mute_set_v1", [thread, false])).toBe(false);
    expect(await rpc("doctor", "chat_mute_list_v1")).toEqual([]);
  });

  it("refuses a conversation the caller is not part of", async () => {
    const thread = await startConversation();
    await expect(rpc("stranger", "chat_mute_set_v1", [thread, true])).rejects.toThrow(/chat_not_allowed/);
    await expect(rpc("stranger", "chat_mute_list_v1")).resolves.toEqual([]);
  });

  it("writes no push row for a muted recipient", async () => {
    const thread = await startConversation();
    await db.exec("update chat_push_control set enabled=true");
    await db.query("insert into push_tokens(user_id,device_id,token,language,platform,is_active,last_seen) values($1,'dev-1','tok-1','ar','android',true,now())", [ids.doctor]);
    await rpc("doctor", "chat_mute_set_v1", [thread, true]);
    await send("client", thread, "من غير إشعار", 1);
    expect((await query("select count(*)::int n from chat_push_queue")).at(0).n).toBe(0);
    expect(await claim()).toBeNull();
  });

  it("skips a delivery that was queued before the mute landed", async () => {
    const thread = await startConversation();
    await db.exec("update chat_push_control set enabled=true");
    await db.query("insert into push_tokens(user_id,device_id,token,language,platform,is_active,last_seen) values($1,'dev-1','tok-1','ar','android',true,now())", [ids.doctor]);
    await send("client", thread, "قبل الكتم", 1);
    expect((await query("select count(*)::int n from chat_push_queue where state='pending'")).at(0).n).toBe(1);
    await rpc("doctor", "chat_mute_set_v1", [thread, true]);
    expect(await claim()).toEqual({ skipped: true });
    expect((await query("select state from chat_push_queue")).at(0).state).toBe("skipped");
  });
});

describe("delete for me", () => {
  it("hides a message from one account only and leaves it for the other", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "رسالة هخفيها", 1);
    expect(await rpc("client", "chat_hide_message_v1", [thread, row.id, true])).toBe(true);
    expect(await rpc("client", "chat_hide_list_v1", [thread])).toEqual([row.id]);
    expect(await rpc("doctor", "chat_hide_list_v1", [thread])).toEqual([]);
    const still = await actor(ids.doctor, async () => query("select body from public.chat_messages where id=$1", [row.id]));
    expect(still[0].body).toBe("رسالة هخفيها");
    expect(await rpc("client", "chat_hide_message_v1", [thread, row.id, false])).toBe(false);
    expect(await rpc("client", "chat_hide_list_v1", [thread])).toEqual([]);
  });

  it("rejects a message from another conversation and a stranger", async () => {
    const one = await startConversation("doctor");
    const two = await startConversation("coach");
    const elsewhere = await send("client", two, "مكان تاني", 1);
    await expect(rpc("client", "chat_hide_message_v1", [one, elsewhere.id, true])).rejects.toThrow(/invalid_hide_target/);
    const own = await send("client", one, "رسالة", 2);
    await expect(rpc("stranger", "chat_hide_message_v1", [one, own.id, true])).rejects.toThrow(/chat_not_allowed/);
    await expect(rpc("stranger", "chat_hide_list_v1", [one])).rejects.toThrow(/chat_not_allowed/);
  });

  it("hiding the same message twice keeps one row", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "مكرر", 1);
    await rpc("client", "chat_hide_message_v1", [thread, row.id, true]);
    await rpc("client", "chat_hide_message_v1", [thread, row.id, true]);
    expect((await query("select count(*)::int n from public.chat_message_hides")).at(0).n).toBe(1);
  });
});

describe("chat push claim", () => {
  it("names the conversation and still carries no message text", async () => {
    const thread = await startConversation("doctor");
    await db.exec("update chat_push_control set enabled=true");
    await db.query("insert into push_tokens(user_id,device_id,token,language,platform,is_active,last_seen) values($1,'dev-1','tok-1','ar','android',true,now())", [ids.doctor]);
    await send("client", thread, "محتوى طبي خاص", 1);
    const payload = await claim();
    expect(Object.keys(payload).sort()).toEqual(["conversation_id", "delivery_id", "language", "token"]);
    expect(payload.conversation_id).toBe(thread);
    expect(JSON.stringify(payload)).not.toContain("محتوى");
  });

  it("is service-role only", async () => {
    await db.exec("set role authenticated");
    await expect(db.query("select chat_push_claim_v1()")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

describe("0078 reactions", () => {
  it("adds one reaction per account per message and returns the chips", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "\u0631\u0633\u0627\u0644\u0629", 1);
    expect(await rpc("client", "chat_react_v1", [thread, row.id, "\u2764\ufe0f"])).toEqual([{ emoji: "\u2764\ufe0f", count: 1, mine: true }]);
    expect(await rpc("doctor", "chat_react_v1", [thread, row.id, "\u2764\ufe0f"])).toEqual([{ emoji: "\u2764\ufe0f", count: 2, mine: true }]);
    expect((await query("select count(*)::int n from public.chat_message_reactions")).at(0).n).toBe(2);
    // One reaction per account: a different emoji replaces the old one.
    const replaced = await rpc("doctor", "chat_react_v1", [thread, row.id, "\ud83d\udc4d"]);
    expect(replaced).toHaveLength(2);
    expect(replaced.find((c) => c.emoji === "\ud83d\udc4d")).toEqual({ emoji: "\ud83d\udc4d", count: 1, mine: true });
    expect(replaced.find((c) => c.emoji === "\u2764\ufe0f")).toEqual({ emoji: "\u2764\ufe0f", count: 1, mine: false });
  });

  it("removes the caller's reaction and never touches the message", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "\u0631\u0633\u0627\u0644\u0629", 1);
    await rpc("client", "chat_react_v1", [thread, row.id, "\ud83d\ude02"]);
    expect(await rpc("client", "chat_react_v1", [thread, row.id, ""])).toEqual([]);
    expect((await query("select body,edited_at,revision from public.chat_messages where id=$1", [row.id])).at(0)).toEqual({ body: "\u0631\u0633\u0627\u0644\u0629", edited_at: null, revision: 0 });
  });

  it("refuses another conversation, a stranger and an unknown emoji", async () => {
    const one = await startConversation("doctor");
    const two = await startConversation("coach");
    const elsewhere = await send("client", two, "\u0645\u0643\u0627\u0646 \u062a\u0627\u0646\u064a", 1);
    await expect(rpc("client", "chat_react_v1", [one, elsewhere.id, "\u2764\ufe0f"])).rejects.toThrow(/invalid_reaction_target/);
    const own = await send("client", one, "\u0631\u0633\u0627\u0644\u0629", 2);
    await expect(rpc("stranger", "chat_react_v1", [one, own.id, "\u2764\ufe0f"])).rejects.toThrow(/chat_not_allowed/);
    await expect(rpc("client", "chat_react_v1", [one, own.id, "\ud83d\udd25"])).rejects.toThrow(/invalid_reaction/);
  });

  it("lists the whole thread for a participant only", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "\u0631\u0633\u0627\u0644\u0629", 1);
    await rpc("doctor", "chat_react_v1", [thread, row.id, "\ud83d\ude4f"]);
    expect(await rpc("client", "chat_reactions_list_v1", [thread])).toEqual([{ message_id: row.id, chips: [{ emoji: "\ud83d\ude4f", count: 1, mine: false }] }]);
    await expect(rpc("stranger", "chat_reactions_list_v1", [thread])).rejects.toThrow(/chat_not_allowed/);
  });

  it("re-runs without losing reactions", async () => {
    const thread = await startConversation();
    const row = await send("client", thread, "\u0631\u0633\u0627\u0644\u0629", 1);
    await rpc("client", "chat_react_v1", [thread, row.id, "\u2764\ufe0f"]);
    await db.exec(sql(REACTIONS));
    expect(await rpc("client", "chat_reactions_list_v1", [thread])).toEqual([{ message_id: row.id, chips: [{ emoji: "\u2764\ufe0f", count: 1, mine: true }] }]);
  });
});

describe("0077 replay", () => {
  it("re-runs without losing rows or breaking a send", async () => {
    const thread = await startConversation();
    const first = await send("client", thread, "قبل الإعادة", 1);
    await send("doctor", thread, "رد", 2, first.id);
    await rpc("doctor", "chat_mute_set_v1", [thread, true]);
    await rpc("client", "chat_hide_message_v1", [thread, first.id, true]);
    await db.exec(sql(TOOLS));
    expect(await rpc("doctor", "chat_mute_list_v1")).toEqual([thread]);
    expect(await rpc("client", "chat_hide_list_v1", [thread])).toEqual([first.id]);
    const after = await send("client", thread, "بعد الإعادة", 3, first.id);
    expect(after.reply_to).toBe(first.id);
    expect((await query("select count(*)::int n from public.chat_messages where conversation_id=$1", [thread])).at(0).n).toBe(3);
  });
});

describe("inbox role line describes the other person", () => {
  const inboxRow = async (user, thread, fn = "chat_inbox_v4") =>
    (await actor(ids[user], () => query(`select * from public.${fn}(p_only=>$1)`, [thread])))[0];

  it("gives the client the doctor's role and the doctor the client's role", async () => {
    const thread = await startConversation("doctor");
    expect((await inboxRow("client", thread)).peer_role).toBe("doctor");
    expect((await inboxRow("doctor", thread)).peer_role).toBe("user");
  });

  it("gives the coach thread the coach's role on both sides", async () => {
    const thread = await startConversation("coach");
    expect((await inboxRow("client", thread)).peer_role).toBe("coach");
    expect((await inboxRow("coach", thread)).peer_role).toBe("user");
  });

  it("labels the developer as support for the user, and the user as a plain user for the developer", async () => {
    const thread = await rpc("client", "chat_start_v2", [ids.owner, "support"]);
    expect((await inboxRow("client", thread)).peer_role).toBe("support");
    expect((await inboxRow("owner", thread)).peer_role).toBe("user");
  });

  it("leaves chat_inbox_v3 exactly as it was for an installed APK", async () => {
    const thread = await startConversation("doctor");
    const old = await inboxRow("client", thread, "chat_inbox_v3");
    expect(Object.keys(old)).not.toContain("peer_role");
    expect(old.kind).toBe("doctor");
    expect(old.peer_label).toBe("doctor");
  });
});

describe("unread divider data", () => {
  it("returns my own read position and leaves the older functions alone", async () => {
    const thread = await startConversation("doctor");
    const first = await send("client", thread, "واحد", 1);
    await send("doctor", thread, "رد", 2);
    const row = (await actor(ids.client, () => query("select * from public.chat_inbox_v5(p_only=>$1)", [thread])))[0];
    expect(Number(row.my_read_seq)).toBe(0);
    expect(Number(row.unread)).toBe(1);
    const replySeq = Number((await query("select seq from public.chat_messages where conversation_id=$1 order by seq desc limit 1", [thread]))[0].seq);
    await rpc("client", "chat_mark_read", [thread, replySeq]);
    const after = (await actor(ids.client, () => query("select * from public.chat_inbox_v5(p_only=>$1)", [thread])))[0];
    expect(Number(after.my_read_seq)).toBe(replySeq);
    expect(Number(after.unread)).toBe(0);
    const doctorRow = (await actor(ids.doctor, () => query("select * from public.chat_inbox_v5(p_only=>$1)", [thread])))[0];
    expect(Number(doctorRow.my_read_seq)).toBe(0);
    const v4 = (await actor(ids.client, () => query("select * from public.chat_inbox_v4(p_only=>$1)", [thread])))[0];
    expect(Object.keys(v4)).not.toContain("my_read_seq");
    expect(Object.keys(v4)).toContain("peer_role");
  });
});

describe("delete for both sides", () => {
  it("removes the row for everyone and leaves the quote behind", async () => {
    const thread = await startConversation("doctor");
    const first = await send("client", thread, "رسالة هتتشال", 1);
    const reply = await send("doctor", thread, "رد عليها", 2, first.id);
    await rpc("client", "chat_delete_for_all_v1", [thread, first.id]);
    expect(await query("select 1 from public.chat_messages where id=$1", [first.id])).toHaveLength(0);
    const other = await actor(ids.doctor, () => query("select id,body,reply_to from public.chat_messages where conversation_id=$1 order by seq", [thread]));
    expect(other.map((r) => r.id)).toEqual([reply.id]);
    expect(other[0].reply_to).toBeNull();
  });

  it("refuses someone who is not the author and someone outside the thread", async () => {
    const thread = await startConversation("doctor");
    const mine = await send("client", thread, "بتاعتي", 1);
    await expect(rpc("doctor", "chat_delete_for_all_v1", [thread, mine.id])).rejects.toThrow(/not_author/);
    await expect(rpc("stranger", "chat_delete_for_all_v1", [thread, mine.id])).rejects.toThrow(/invalid_delete_target/);
    expect(await query("select 1 from public.chat_messages where id=$1", [mine.id])).toHaveLength(1);
  });

  it("deletes only the chosen row", async () => {
    const thread = await startConversation("doctor");
    const one = await send("client", thread, "واحد", 1);
    const two = await send("client", thread, "اتنين", 2);
    await rpc("client", "chat_delete_for_all_v1", [thread, one.id]);
    const left = await query("select id from public.chat_messages where conversation_id=$1", [thread]);
    expect(left.map((r) => r.id)).toEqual([two.id]);
  });
});

describe("search across my conversations", () => {
  const search = (user, q, before = null) => actor(ids[user], () => query("select * from public.chat_search_mine_v1($1,$2)", [q, before]));
  it("finds a word in every thread the caller is in, newest first, with the other person named", async () => {
    const doctorThread = await startConversation("doctor");
    const coachThread = await startConversation("coach");
    await send("client", doctorThread, "البروتين عالي النهارده", 1);
    await send("client", coachThread, "البروتين ناقص في التمرين", 2);
    await send("client", doctorThread, "رسالة ملهاش علاقة", 3);
    const hits = await search("client", "البروتين");
    expect(hits).toHaveLength(2);
    expect(hits.map((h) => h.conversation_id)).toEqual([coachThread, doctorThread]);
    expect(hits[1].peer_label).toBe("doctor");
    expect(hits[0].kind).toBe("coach");
  });

  it("never shows a stranger's messages or a thread the caller is not in", async () => {
    const thread = await startConversation("doctor");
    await send("client", thread, "سر بيني وبين الدكتور", 1);
    expect(await search("stranger", "سر بيني")).toHaveLength(0);
  });

  it("skips a message the caller deleted for themselves, and ignores a one-letter query", async () => {
    const thread = await startConversation("doctor");
    const mine = await send("client", thread, "كلمة مخصوصة للبحث", 1);
    expect(await search("client", "مخصوصة")).toHaveLength(1);
    await rpc("client", "chat_hide_message_v1", [thread, mine.id, true]);
    expect(await search("client", "مخصوصة")).toHaveLength(0);
    expect(await search("client", "م")).toHaveLength(0);
  });
});

describe("message requests", () => {
  const directWith = async (from, to) => {
    await db.query("insert into public.chat_direct_links(a,b) values(least($1::uuid,$2::uuid),greatest($1::uuid,$2::uuid)) on conflict do nothing", [ids[from], ids[to]]);
    return rpc(from, "chat_start_v2", [ids[to], "direct"]);
  };

  it("holds a brand new direct thread as a request, with no unread for the recipient", async () => {
    const thread = await directWith("client", "stranger");
    await send("client", thread, "أول رسالة", 1);
    const row = await query("select request_state, requested_by from public.chat_conversations where id=$1", [thread]);
    expect(row[0].request_state).toBe("pending");
    expect(row[0].requested_by).toBe(ids.client);
    const inbox = await actor(ids.stranger, () => query("select * from public.chat_inbox_v6(p_only=>$1)", [thread]));
    expect(inbox[0].request_state).toBe("pending");
    expect(Number(inbox[0].unread)).toBe(0);
  });

  it("leaves coach, doctor and support threads exactly as they were", async () => {
    const coach = await startConversation("coach");
    const doctor = await startConversation("doctor");
    const support = await rpc("client", "chat_start_v2", [ids.owner, "support"]);
    for (const id of [coach, doctor, support]) {
      expect((await query("select request_state from public.chat_conversations where id=$1", [id]))[0].request_state).toBe("accepted");
    }
  });

  it("answers only as the recipient, and only while pending", async () => {
    const thread = await directWith("client", "stranger");
    await expect(rpc("client", "chat_request_answer_v1", [thread, true])).rejects.toThrow(/not_recipient/);
    expect((await rpc("stranger", "chat_request_answer_v1", [thread, true])).state).toBe("accepted");
    expect((await query("select request_state from public.chat_conversations where id=$1", [thread]))[0].request_state).toBe("accepted");
    await expect(rpc("stranger", "chat_request_answer_v1", [thread, true])).rejects.toThrow(/request_not_pending/);
  });

  it("declining hides it from the recipient and leaves the sender's own thread alone", async () => {
    const thread = await directWith("client", "stranger");
    await rpc("stranger", "chat_request_answer_v1", [thread, false]);
    expect((await query("select request_state from public.chat_conversations where id=$1", [thread]))[0].request_state).toBe("declined");
    expect(await actor(ids.stranger, () => query("select * from public.chat_inbox_v6(p_only=>$1)", [thread]))).toHaveLength(0);
    const mine = await actor(ids.client, () => query("select * from public.chat_inbox_v6(p_only=>$1)", [thread]));
    expect(mine).toHaveLength(1);
    expect((await query("select count(*)::int n from public.chat_push_queue"))[0].n).toBe(0);
  });

  it("sends nothing to the phone while the request is pending", async () => {
    const thread = await directWith("client", "stranger");
    await db.exec("update chat_push_control set enabled=true");
    await db.query("insert into push_tokens(user_id,device_id,token,language,platform,is_active,last_seen) values($1,'dev-r','tok-r','ar','android',true,now())", [ids.stranger]);
    await send("client", thread, "رسالة جوه طلب", 1);
    expect((await query("select count(*)::int n from public.chat_push_queue"))[0].n).toBe(1);
    expect(await claim()).toEqual({ skipped: true });
    expect((await query("select state from public.chat_push_queue"))[0].state).toBe("skipped");
  });
});

describe("message request transitions with two accounts", () => {
  const directWith = async (from, to) => {
    await db.query("insert into public.chat_direct_links(a,b) values(least($1::uuid,$2::uuid),greatest($1::uuid,$2::uuid)) on conflict do nothing", [ids[from], ids[to]]);
    return rpc(from, "chat_start_v2", [ids[to], "direct"]);
  };
  const token = () => db.query("insert into push_tokens(user_id,device_id,token,language,platform,is_active,last_seen) values($1,'dev-t','tok-t','ar','android',true,now())", [ids.stranger]);

  it("suppresses a row that was queued before the decline, and a later message too", async () => {
    const thread = await directWith("client", "stranger");
    await db.exec("update chat_push_control set enabled=true");
    await token();
    await send("client", thread, "أول رسالة قبل الرفض", 1);
    expect((await query("select count(*)::int n from public.chat_push_queue"))[0].n).toBe(1);
    await rpc("stranger", "chat_request_answer_v1", [thread, false]);
    expect(await claim()).toEqual({ skipped: true });
    expect((await query("select state from public.chat_push_queue"))[0].state).toBe("skipped");
    await send("client", thread, "رسالة بعد الرفض", 2);
    expect(await query("select id from public.chat_push_queue where state='pending'")).toHaveLength(1);
    expect(await claim()).toEqual({ skipped: true });
    expect((await query("select count(*)::int n from public.chat_push_queue where state='pending'"))[0].n).toBe(0);
  });

  it("pushes normally once the recipient accepts", async () => {
    const thread = await directWith("client", "stranger");
    await db.exec("update chat_push_control set enabled=true");
    await token();
    await rpc("stranger", "chat_request_answer_v1", [thread, true]);
    await send("client", thread, "رسالة بعد القبول", 1);
    const payload = await claim();
    expect(payload.skipped).toBeUndefined();
    expect(payload.conversation_id).toBe(thread);
    expect(payload.delivery_id).toBeTruthy();
  });
});
