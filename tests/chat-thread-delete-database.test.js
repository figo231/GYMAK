// @vitest-environment node
// 0087 on top of the real 0024/0025/0027/0033/0037/0038/0039/0041/0046/0053/
// 0077/0078/0079/0080/0081/0082/0083 chain, on an embedded PostgreSQL engine.
// No production access.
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
  "0077_chat_thread_tools.sql",
  "0078_chat_reactions.sql",
  "0079_chat_inbox_peer_role.sql",
  "0080_chat_inbox_read_seq.sql",
  "0081_chat_delete_for_all.sql",
  "0082_chat_search_mine.sql",
  "0083_chat_message_requests.sql",
];
const MIGRATION = "0087_chat_thread_delete.sql";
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

// Every inbox version returns a table, so it is read as a set, not as one value.
const inbox = (user, name = "chat_inbox_v7", args = []) =>
  actor(ids[user], () => query(`select * from public.${name}(${args.map((_, i) => "$" + (i + 1)).join(",")})`, args));

async function startConversation(kind = "doctor") {
  return rpc("client", "chat_start_v2", [ids[kind], kind]);
}
async function send(user, thread, body, n, reply = null) {
  return rpc(user, "chat_send_v3", [thread, body, nonce(n), reply]);
}
const messageCount = async (thread) => (await query("select count(*)::int n from public.chat_messages where conversation_id=$1", [thread]))[0].n;
const deleteRow = async (thread) => (await query("select count(*)::int n from public.chat_thread_deletes where conversation_id=$1", [thread]))[0].n;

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
  await db.exec(sql(MIGRATION));
});

describe("delete a conversation from my own inbox", () => {
  it("hides it for me and leaves the other side exactly as it was", async () => {
    const thread = await startConversation();
    await send("client", thread, "أول رسالة", 1);
    await send("doctor", thread, "رد الدكتور", 2);
    const before = await inbox("doctor");
    expect(before).toHaveLength(1);
    const was = before[0];

    expect(await rpc("client", "chat_thread_delete_v1", [thread])).toMatchObject({ deleted: true, conversation_id: thread, hidden_through_seq: expect.anything() });

    expect(await inbox("client")).toHaveLength(0);
    const after = await inbox("doctor");
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({
      id: was.id, peer_id: was.peer_id, peer_label: was.peer_label, peer_role: was.peer_role,
      request_state: was.request_state, my_read_seq: was.my_read_seq, unread: was.unread,
      writable: was.writable, blocked: was.blocked, preview: was.preview, verified: was.verified,
    });
    expect(String(after[0].last_message_at)).toBe(String(was.last_message_at));
    // Nothing was deleted for either side: the rows are all still there.
    expect(await messageCount(thread)).toBe(2);
  });

  it("brings the conversation back on its own when the other person writes again", async () => {
    const thread = await startConversation();
    await send("client", thread, "رسالة قبل المسح", 1);
    await rpc("client", "chat_thread_delete_v1", [thread]);
    expect(await inbox("client")).toHaveLength(0);

    await send("doctor", thread, "رسالة جديدة بعد المسح", 2);
    const rows = await inbox("client");
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(thread);
    expect(rows[0].preview).toBe("رسالة جديدة بعد المسح");
    expect(Number(rows[0].unread)).toBe(1);
  });

  it("keeps every message, my read position and the other side's receipts", async () => {
    const thread = await startConversation();
    await send("client", thread, "واحد", 1);
    const second = await send("doctor", thread, "اتنين", 2);
    await rpc("client", "chat_mark_read", [thread, Number(second.seq)]);
    const before = (await query("select client_read_seq, professional_read_seq from public.chat_conversations where id=$1", [thread]))[0];

    await rpc("client", "chat_thread_delete_v1", [thread]);

    const after = (await query("select client_read_seq, professional_read_seq from public.chat_conversations where id=$1", [thread]))[0];
    expect(after).toEqual(before);
    // Opening the thread by id still works: a push tap or a direct link is not an error.
    const opened = await inbox("client", "chat_inbox_v7", [thread]);
    expect(opened).toHaveLength(1);
    expect(opened[0].preview).toBe("اتنين");
    const mine = await actor(ids.client, () => query("select body from public.chat_messages where conversation_id=$1 order by seq", [thread]));
    expect(mine.map((m) => m.body)).toEqual(["واحد", "اتنين"]);
  });

  it("changes none of the role label, request state, mute or read position", async () => {
    const thread = await startConversation();
    await send("client", thread, "قبل", 1);
    await rpc("client", "chat_mute_set_v1", [thread, true]);
    const before = (await inbox("client"))[0];

    await rpc("client", "chat_thread_delete_v1", [thread]);
    await send("doctor", thread, "بعد", 2);

    const after = (await inbox("client"))[0];
    expect(after.peer_role).toBe(before.peer_role);
    expect(after.request_state).toBe(before.request_state);
    expect(after.writable).toBe(before.writable);
    expect(after.blocked).toBe(before.blocked);
    expect(after.my_read_seq).toEqual(before.my_read_seq);
    expect(await rpc("client", "chat_mute_list_v1", [])).toContain(thread);
  });

  it("still lists a blocked thread, and a delete leaves the block alone", async () => {
    const thread = await startConversation();
    await send("client", thread, "واحد", 1);
    await rpc("client", "chat_block", [ids.doctor]);
    expect((await inbox("client"))[0].blocked).toBe(true);

    await rpc("client", "chat_thread_delete_v1", [thread]);
    expect(await inbox("client")).toHaveLength(0);

    await rpc("client", "chat_unblock", [ids.doctor]);
    await send("doctor", thread, "رسالة بعد فك الحظر", 2);
    const rows = await inbox("client");
    expect(rows).toHaveLength(1);
    expect(rows[0].blocked).toBe(false);
    expect(rows[0].writable).toBe(true);
  });

  it("dismisses a pending request for me and leaves the sender's row as it was", async () => {
    // A member-to-member thread: the direct link is what 0083 turns into a pending request.
    await db.query("insert into public.chat_direct_links(a,b) values($1,$2) on conflict do nothing", [ids.sender, ids.client]);
    const thread = await rpc("client", "chat_start_v2", [ids.sender, "direct"]);
    expect((await inbox("sender"))[0].request_state).toBe("pending");

    await rpc("sender", "chat_thread_delete_v1", [thread]);

    expect(await inbox("sender")).toHaveLength(0);
    const sender = (await inbox("client"))[0];
    expect(sender.request_state).toBe("pending");
    expect(String(sender.requested_by)).toBe(ids.client);
  });

  it("leaves chat_inbox_v3, v5 and v6 exactly as they were for an installed APK", async () => {
    const thread = await startConversation();
    await send("client", thread, "قديمة", 1);
    await rpc("client", "chat_thread_delete_v1", [thread]);
    expect(await inbox("client")).toHaveLength(0);
    expect(await inbox("client", "chat_inbox_v6")).toHaveLength(1);
    expect(await inbox("client", "chat_inbox_v5")).toHaveLength(1);
    expect(await inbox("client", "chat_inbox_v3")).toHaveLength(1);
  });

  it("keeps one row per account and conversation after a second delete", async () => {
    const thread = await startConversation();
    await send("client", thread, "واحد", 1);
    await rpc("client", "chat_thread_delete_v1", [thread]);
    await send("doctor", thread, "اتنين", 2);
    expect(await inbox("client")).toHaveLength(1);

    await rpc("client", "chat_thread_delete_v1", [thread]);
    expect(await inbox("client")).toHaveLength(0);
    expect(await deleteRow(thread)).toBe(1);
    expect(await messageCount(thread)).toBe(2);
  });

  it("hides a conversation with no messages until its first message arrives", async () => {
    const thread = await startConversation();
    await rpc("client", "chat_thread_delete_v1", [thread]);
    expect(await inbox("client")).toHaveLength(0);
    await send("doctor", thread, "أول رسالة بعد المسح", 1);
    expect(await inbox("client")).toHaveLength(1);
  });

  it("refuses someone outside the conversation and writes nothing", async () => {
    const thread = await startConversation();
    await expect(rpc("stranger", "chat_thread_delete_v1", [thread])).rejects.toThrow(/chat_not_allowed/);
    await expect(rpc("client", "chat_thread_delete_v1", [null])).rejects.toThrow(/invalid_delete_thread/);
    expect((await query("select count(*)::int n from public.chat_thread_deletes"))[0].n).toBe(0);
  });

  it("still lets message search reach the thread, so no history is lost", async () => {
    const thread = await startConversation();
    await send("client", thread, "كلمة مميزة", 1);
    await rpc("client", "chat_thread_delete_v1", [thread]);
    const hits = await actor(ids.client, () => query("select * from public.chat_search_mine_v1($1)", ["كلمة مميزة"]));
    expect(hits).toHaveLength(1);
    expect(hits[0].conversation_id).toBe(thread);
  });

  it("re-runs the migration without losing a delete or breaking the inbox", async () => {
    const thread = await startConversation();
    await send("client", thread, "واحد", 1);
    await rpc("client", "chat_thread_delete_v1", [thread]);
    await db.exec(sql(MIGRATION));
    expect(await inbox("client")).toHaveLength(0);
    await send("doctor", thread, "اتنين", 2);
    expect(await inbox("client")).toHaveLength(1);
    expect(await deleteRow(thread)).toBe(1);
  });

  it("keeps the table closed to the app roles, like the mute and hide tables", async () => {
    await expect(actor(ids.client, () => query("select * from public.chat_thread_deletes"))).rejects.toThrow();
    await expect(actor(ids.client, () => query("insert into public.chat_thread_deletes(user_id,conversation_id,hidden_through_seq) values($1,$2,0)", [ids.client, ids.client]))).rejects.toThrow();
  });
});
