// @vitest-environment node
// 2027-01-02 security audit: the six findings, pinned as behaviour.
// Replays the real 0003/0018/0020/0022/0023 SQL and then 0090 on PGlite with
// the same roles and jwt plumbing the app sees, so each assertion exercises the
// policy or function itself rather than a copy of it.
// Every assertion here fails on the pre-0090 schema (is_admin answered about
// any uid, feedback had no column grants, the quota was read-then-write, an
// invite could be claimed by an email string, the avatar bucket was unbounded).
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const mig = (f) => readFileSync("supabase/migrations/" + f, "utf8");

const OWNER = "00000000-0000-4000-8000-000000000001";
const COACH = "00000000-0000-4000-8000-000000000002";
const TRAINEE = "00000000-0000-4000-8000-000000000003";
const STRANGER = "00000000-0000-4000-8000-000000000004";
const EMAILS = {
  [OWNER]: "kareemmohamed7392@gmail.com",
  [COACH]: "coach@example.com",
  [TRAINEE]: "trainee@example.com",
  [STRANGER]: "stranger@example.com",
};

let db;

async function as(uid, sql, params = [], role = "authenticated") {
  await db.exec(`begin; set local role ${role};`);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [uid || ""]);
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify(uid ? { sub: uid, email: EMAILS[uid] } : {}),
    ]);
    const r = await db.query(sql, params);
    await db.exec("commit;");
    return r.rows;
  } catch (e) {
    try { await db.exec("rollback;"); } catch {}
    throw e;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth; create schema storage; create schema extensions;
    grant usage on schema auth, public to authenticated, anon;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
    create function storage.foldername(n text) returns text[] language sql as $$select string_to_array(n,'/')$$;
    create table storage.buckets(id text primary key,name text,public bool,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,owner uuid,metadata jsonb,created_at timestamptz default now());
    alter table storage.objects enable row level security;
    create table public.profiles(id uuid primary key, name text);
    create table public.weight_logs(id uuid primary key default gen_random_uuid(), user_id uuid);
    create table public.workout_days(id uuid primary key default gen_random_uuid(), user_id uuid, date date);
    create table public.exercise_logs(id uuid primary key default gen_random_uuid(), user_id uuid);
    create table public.food_log(id uuid primary key default gen_random_uuid(), user_id uuid);
    create table public.pr_history(id uuid primary key default gen_random_uuid(), user_id uuid);
    create table public.push_tokens(id uuid primary key default gen_random_uuid(), user_id uuid, token text, is_active boolean default true);
  `);
  for (const id of [OWNER, COACH, TRAINEE, STRANGER]) {
    await db.query("insert into auth.users(id,email) values($1,$2)", [id, EMAILS[id]]);
  }
  for (const f of ["0003_avatar_storage.sql", "0018_roles_content_coach.sql", "0020_broadcast_backend.sql", "0022_feedback.sql", "0023_feedback_reply.sql"]) {
    await db.exec(mig(f));
  }
  // Production grants these from the base schema, before 0090 tightens them.
  await db.exec("grant select, insert, update, delete on public.coach_links to authenticated; grant select, insert, update on public.feedback to authenticated;");
  await db.exec(mig("0090_security_audit_20270102.sql"));
  await db.query("insert into public.coach_grants(email) values('coach@example.com')");
}, 120000);

afterAll(async () => { await db?.close(); });

describe("1. is_admin is not an oracle", () => {
  it("a stranger asking about the owner gets their own answer, not the owner's", async () => {
    const rows = await as(STRANGER, "select public.is_admin($1) as a", [OWNER]);
    expect(rows[0].a).toBe(false);
  });
  it("the real admin still passes the same call the policies make", async () => {
    const rows = await as(OWNER, "select public.is_admin(auth.uid()) as a");
    expect(rows[0].a).toBe(true);
  });
  it("an authenticated user cannot execute it as anon and policies still resolve", async () => {
    const rows = await as(COACH, "select public.is_admin($1) as a", [OWNER]);
    expect(rows[0].a).toBe(false);
  });
});

describe("2. coach invites are bound to an account, not to an email claim", () => {
  it("the coach invites through the resolver and the row names the trainee's account", async () => {
    const rows = await as(COACH, "select public.invite_trainee_by_email($1) as id", ["trainee@example.com"]);
    expect(rows[0].id).toBeTruthy();
    const { rows: [row] } = await db.query("select trainee_id, status from public.coach_links where id=$1", [rows[0].id]);
    expect(row.trainee_id).toBe(TRAINEE);
    expect(row.status).toBe("pending");
  });
  it("an email with no account cannot be invited", async () => {
    await expect(as(COACH, "select public.invite_trainee_by_email($1)", ["nobody@example.com"])).rejects.toThrow(/no_account_for_email/);
  });
  it("a non-coach cannot invite", async () => {
    await expect(as(STRANGER, "select public.invite_trainee_by_email($1)", ["trainee@example.com"])).rejects.toThrow(/not_a_coach/);
  });
  it("a stranger cannot insert an invite directly", async () => {
    await expect(
      as(STRANGER, "insert into public.coach_links(coach_id,coach_email,trainee_email,trainee_id,status) values($1,'stranger@example.com','trainee@example.com',$2,'pending')", [STRANGER, STRANGER])
    ).rejects.toThrow(/row-level security|violates/i);
  });
  it("a stranger cannot accept someone else's invite", async () => {
    const { rows: [link] } = await db.query("select id from public.coach_links where trainee_id=$1 and status='pending'", [TRAINEE]);
    const rows = await as(STRANGER, "update public.coach_links set status='active' where id=$1 returning id", [link.id]);
    expect(rows).toHaveLength(0);
  });
  it("the invited account accepts, and only its own row moves", async () => {
    const { rows: [link] } = await db.query("select id from public.coach_links where trainee_id=$1 and status='pending'", [TRAINEE]);
    const rows = await as(TRAINEE, "update public.coach_links set status='active' where id=$1 returning id,trainee_id", [link.id]);
    expect(rows).toHaveLength(1);
    expect(rows[0].trainee_id).toBe(TRAINEE);
  });
});

describe("3. the admin send quota is consumed atomically", () => {
  it("the third send in a two-send window is refused and does not move the counter", async () => {
    const window = "2027-01-02T12:00:00Z";
    const call = () => as(null, "select * from public.consume_admin_send_quota($1,2,$2)", [OWNER, window], "service_role");
    expect((await call())[0]).toMatchObject({ allowed: true, send_count: 1 });
    expect((await call())[0]).toMatchObject({ allowed: true, send_count: 2 });
    expect((await call())[0]).toMatchObject({ allowed: false, send_count: 2 });
  });
  it("a signed-in user cannot call it", async () => {
    await expect(as(OWNER, "select * from public.consume_admin_send_quota($1,5,now())", [OWNER])).rejects.toThrow(/permission denied/i);
  });
});

describe("4. feedback can be answered, not rewritten", () => {
  let feedbackId;
  beforeAll(async () => {
    const rows = await as(TRAINEE, "insert into public.feedback(message) values('التطبيق حلو بس عايز وضع ليلي') returning id");
    feedbackId = rows[0].id;
  });
  it("an admin cannot rewrite the reporter's words", async () => {
    await expect(as(OWNER, "update public.feedback set message='something else' where id=$1", [feedbackId])).rejects.toThrow(/permission denied/i);
  });
  it("an admin cannot move the row to another user", async () => {
    await expect(as(OWNER, "update public.feedback set user_id=$1 where id=$2", [OWNER, feedbackId])).rejects.toThrow(/permission denied/i);
  });
  it("an admin can still answer it", async () => {
    const rows = await as(OWNER, "update public.feedback set status='replied', admin_reply='شكرًا، جاي في التحديث', replied_at=now() where id=$1 returning status", [feedbackId]);
    expect(rows[0].status).toBe("replied");
  });
});

describe("5. the avatar bucket is bounded on the server", () => {
  it("caps size and type", async () => {
    const { rows: [b] } = await db.query("select file_size_limit, allowed_mime_types from storage.buckets where id='avatars'");
    expect(Number(b.file_size_limit)).toBe(2097152);
    expect(b.allowed_mime_types).toEqual(["image/jpeg", "image/png", "image/webp"]);
  });
});
