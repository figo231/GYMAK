// @vitest-environment node
// Migration 0076: a coach-authored program travels with the assignment, and the
// new column does not widen who can write or read the row.
// Runs the real 0019 + 0076 SQL on PGlite against the same role setup the app
// sees in Supabase. 0018's coach_can_see is reproduced here (minus its is_coach
// check, which no column in this table depends on).
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const coach = "00000000-0000-4000-8000-000000000001";
const trainee = "00000000-0000-4000-8000-000000000002";
const otherCoach = "00000000-0000-4000-8000-000000000003";
const otherTrainee = "00000000-0000-4000-8000-000000000004";
const stranger = "00000000-0000-4000-8000-000000000005";

const EMAILS = {
  [coach]: "coach@example.com",
  [trainee]: "trainee@example.com",
  [otherCoach]: "other@example.com",
  [otherTrainee]: "other-trainee@example.com",
  [stranger]: "stranger@example.com",
};

const body = {
  name: "برنامج المدرب",
  days: [{ title: "يوم أ", exerciseIds: ["squat-barbell"], plan: { "squat-barbell": { sets: 5, reps: 5 } } }],
};

let db;

async function actor(id, sql, params = [], role = "authenticated") {
  await db.exec(`begin; set local role ${role};`);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [id || ""]);
    await db.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(id ? { sub: id, email: EMAILS[id] } : {})]);
    const r = await db.query(sql, params);
    await db.exec("commit;");
    return r.rows;
  } catch (e) {
    await db.exec("rollback;");
    throw e;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role authenticated; create role anon; create schema auth;");
  await db.exec(`
    grant usage on schema auth, public to authenticated, anon;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
    -- Supabase hands new public tables to anon and authenticated by default; 0019
    -- then takes anon's access away. Reproduce that so the revoke is really tested.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    create table public.coach_links (
      id uuid primary key default gen_random_uuid(),
      coach_id uuid not null references auth.users (id) on delete cascade,
      trainee_id uuid references auth.users (id) on delete cascade,
      status text not null default 'pending'
    );
    alter table public.coach_links enable row level security;
    create function public.coach_can_see(trainee uuid) returns boolean language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.coach_links l where l.coach_id = auth.uid() and l.trainee_id = trainee and l.status = 'active');
    $$;
  `);
  await db.exec(readFileSync("supabase/migrations/0019_coach_assignments.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/0076_coach_assignment_program.sql", "utf8"));
});

afterAll(async () => { await db.close(); });

beforeEach(async () => {
  await db.exec("delete from public.coach_assignments; delete from public.coach_links; delete from auth.users;");
  for (const [id, email] of Object.entries(EMAILS)) await db.query("insert into auth.users values($1,$2)", [id, email]);
  await db.query("insert into public.coach_links(coach_id,trainee_id,status) values($1,$2,'active'),($3,$4,'active')", [coach, trainee, otherCoach, otherTrainee]);
});

describe("coach_assignments.program", () => {
  it("is a jsonb column on the existing table", async () => {
    const r = await db.query("select data_type, is_nullable from information_schema.columns where table_name='coach_assignments' and column_name='program'");
    expect(r.rows).toEqual([{ data_type: "jsonb", is_nullable: "YES" }]);
  });

  it("lets a linked coach send a custom program and the trainee read it back", async () => {
    await actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [coach, EMAILS[coach], trainee, "custom-abc", JSON.stringify(body)]);
    const rows = await actor(trainee, "select program_id, program from public.coach_assignments where trainee_id=$1", [trainee]);
    expect(rows).toHaveLength(1);
    expect(rows[0].program_id).toBe("custom-abc");
    expect(rows[0].program).toEqual(body);
    // A built-in program still travels as just the id.
    await actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id) values($1,$2,$3,$4)",
      [coach, EMAILS[coach], trainee, "strength-5x5"]);
    const built = await actor(trainee, "select program from public.coach_assignments where program_id='strength-5x5'");
    expect(built[0].program).toBe(null);
  });

  it("does not let a coach write to a trainee they are not linked to", async () => {
    await expect(actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [coach, EMAILS[coach], otherTrainee, "custom-abc", JSON.stringify(body)])).rejects.toThrow(/row-level security/);
    await expect(actor(otherCoach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [otherCoach, EMAILS[otherCoach], trainee, "custom-abc", JSON.stringify(body)])).rejects.toThrow(/row-level security/);
  });

  it("keeps the row readable only by the two people on it", async () => {
    await actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [coach, EMAILS[coach], trainee, "custom-abc", JSON.stringify(body)]);
    expect(await actor(coach, "select id from public.coach_assignments")).toHaveLength(1);
    expect(await actor(trainee, "select id from public.coach_assignments")).toHaveLength(1);
    expect(await actor(stranger, "select id from public.coach_assignments")).toHaveLength(0);
    expect(await actor(otherCoach, "select id from public.coach_assignments")).toHaveLength(0);
  });

  it("keeps update and anonymous access closed", async () => {
    await actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id) values($1,$2,$3,$4)",
      [coach, EMAILS[coach], trainee, "strength-5x5"]);
    await expect(actor(coach, "update public.coach_assignments set program=$1", [JSON.stringify(body)])).rejects.toThrow(/permission denied/);
    await expect(actor(null, "select id from public.coach_assignments", [], "anon")).rejects.toThrow(/permission denied/);
    await expect(actor(null, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id) values($1,$2,$3,$4)",
      [coach, EMAILS[coach], trainee, "x"], "anon")).rejects.toThrow(/permission denied/);
  });

  it("refuses a body that is not a small program", async () => {
    const insert = (program) => actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [coach, EMAILS[coach], trainee, "custom-abc", program]);
    await expect(insert(JSON.stringify("just a string"))).rejects.toThrow(/coach_assignments_program_shape/);
    await expect(insert(JSON.stringify({ days: body.days }))).rejects.toThrow(/coach_assignments_program_shape/);
    await expect(insert(JSON.stringify({ name: "x", days: [] }))).rejects.toThrow(/coach_assignments_program_shape/);
    await expect(insert(JSON.stringify({ name: "x", days: Array.from({ length: 8 }, () => body.days[0]) }))).rejects.toThrow(/coach_assignments_program_shape/);
    await expect(insert(JSON.stringify({ name: "x", days: body.days, junk: "y".repeat(30000) }))).rejects.toThrow(/coach_assignments_program_shape/);
  });

  it("re-runs safely", async () => {
    await db.exec(readFileSync("supabase/migrations/0076_coach_assignment_program.sql", "utf8"));
    await actor(coach, "insert into public.coach_assignments(coach_id,coach_email,trainee_id,program_id,program) values($1,$2,$3,$4,$5)",
      [coach, EMAILS[coach], trainee, "custom-abc", JSON.stringify(body)]);
    expect(await actor(trainee, "select program from public.coach_assignments")).toHaveLength(1);
  });
});
