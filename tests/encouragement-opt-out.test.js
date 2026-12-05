// @vitest-environment node
// Proves the release-42 audience rule on a real Postgres (PGlite): the daily
// encouragement push goes to every account with a live Android device unless it
// opted out, once per local day, and the switch is what opts out.
import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";

const KNOWN = [
  "0015_sprint10_dispatch_support.sql",
  "0016_admin_profiles_read.sql",
  "0017_admin_topic_subscriptions_read.sql",
  "0048_chat_free_schedules.sql",
];

const U = {
  optedOutRow: "00000000-0000-4000-8000-00000000000a",
  defaultOn: "00000000-0000-4000-8000-00000000000b",
  optedOutPush: "00000000-0000-4000-8000-00000000000c",
  noLiveDevice: "00000000-0000-4000-8000-00000000000d",
};

it("the daily encouragement push reaches everyone who did not opt out, once a day", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role authenticated;create role anon;create role service_role;create role postgres_x;create schema auth;create schema storage;create schema extensions;grant usage on schema auth,public to authenticated,anon;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,created_at timestamptz default now());create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.role()returns text language sql as $$select 'authenticated'$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;create function storage.foldername(n text)returns text[] language sql as $$select string_to_array(n,'/')$$;create table storage.buckets(id text primary key,name text,public bool,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,owner uuid,metadata jsonb,created_at timestamptz default now());alter table storage.objects enable row level security;`);
    for (const f of readdirSync("supabase/migrations").sort()) {
      if (KNOWN.includes(f)) continue;
      try {
        await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
      } catch {
        try { await db.exec("rollback"); } catch { /* same known exceptions as the replay test */ }
      }
    }

    await db.query("insert into auth.users(id,email) values ($1,'a@x'),($2,'b@x'),($3,'c@x'),($4,'d@x')", [U.optedOutRow, U.defaultOn, U.optedOutPush, U.noLiveDevice]);
    await db.query(
      `insert into push_tokens(user_id,device_id,platform,token,is_active,last_seen) values
        ($1,'dev-a','android','tok-a',true,now()),
        ($2,'dev-b-new','android','tok-b-new',true,now()),
        ($2,'dev-b-old','android','tok-b-old',true,now()-interval '1 hour'),
        ($3,'dev-c','android','tok-c',true,now()),
        ($4,'dev-d','android','tok-d',false,now())`,
      [U.optedOutRow, U.defaultOn, U.optedOutPush, U.noLiveDevice]
    );
    // a: switched it off in settings. c: turned the device push category off.
    await db.query("insert into encouragement_preferences(user_id,enabled) values($1,false)", [U.optedOutRow]);
    await db.query("insert into push_preferences(user_id,category,enabled) values($1,'encouragement',false)", [U.optedOutPush]);
    // Only the owner-approved text can be sent, and the claim window must cover now.
    await db.exec(`update encouragement_config set enabled=true, approved_text_version='encouragement-v1', approved_text_hash=encouragement_text_hash(), local_time=(clock_timestamp() at time zone 'Africa/Cairo')::time`);
    const newest = (await db.query("select id from push_tokens where device_id='dev-b-new'")).rows[0].id;

    await db.exec("reset role");
    const claim = async () => (await db.query("select * from claim_encouragement()")).rows;

    const first = await claim();
    expect(first.map((r) => r.user_id)).toEqual([U.defaultOn]);
    expect(first[0].token_id).toBe(newest);
    expect(first[0].message_id).toBeGreaterThanOrEqual(1);

    // never twice in one local day
    expect(await claim()).toEqual([]);

    // the switch opts the account out, and a new day then skips it
    await db.query("delete from encouragement_deliveries");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [U.defaultOn]);
    await db.exec("set role authenticated");
    await db.query("select set_my_encouragement(false,null,$1)", [U.defaultOn]);
    const mine = (await db.query("select my_encouragement() as v")).rows[0].v;
    expect(mine.enabled).toBe(false);
    expect(mine.opted_out).toBe(true);
    await db.exec("reset role");
    expect(await claim()).toEqual([]);

    // switching it back on needs a registered Android device and clears the opt-out
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [U.defaultOn]);
    await db.exec("set role authenticated");
    await expect(db.query("select set_my_encouragement(true,'not-a-device',$1)", [U.defaultOn])).rejects.toThrow("android_device_required");
    await db.query("select set_my_encouragement(true,'dev-b-new',$1)", [U.defaultOn]);
    const back = (await db.query("select my_encouragement() as v")).rows[0].v;
    expect(back.enabled).toBe(true);
    expect(back.opted_out).toBe(false);
    await db.exec("reset role");
    const again = await claim();
    expect(again.map((r) => r.user_id)).toEqual([U.defaultOn]);
  } finally {
    await db.close();
  }
}, 60000);
