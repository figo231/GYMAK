// @vitest-environment node
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/pending-approval/0074_referrals.sql", "utf8");
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const c = "00000000-0000-4000-8000-000000000003";
const old = "00000000-0000-4000-8000-000000000004";
let db;

async function actor(id, sql, role = "authenticated") {
  await db.exec("begin;set local role " + role);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [id || ""]);
    const r = await db.query(sql);
    await db.exec("commit");
    return r.rows;
  } catch (e) { await db.exec("rollback"); throw e; }
}

beforeAll(async () => { db = new PGlite(); await db.exec("create role authenticated;create role anon;create role service_role;"); });
afterAll(async () => { await db.close(); });

beforeEach(async () => {
  await db.exec(`drop schema public cascade;drop schema if exists auth cascade;create schema public;create schema auth;
  grant usage on schema public,auth to authenticated,anon,service_role;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,username text not null default '',member_since date not null default current_date,xp integer not null default 0);
  insert into auth.users values('${a}'),('${b}'),('${c}'),('${old}');
  insert into public.profiles(id,username,member_since) values('${a}','kareem',current_date),('${b}','mostafa',current_date),('${c}','mostafa',current_date),('${old}','oldtimer',current_date-120);
  ` + migration);
});

describe("referral codes", () => {
  it("creates a stable code from the username and keeps two identical names apart", async () => {
    const first = (await actor(a, "select public.my_referral_code() code"))[0].code;
    const again = (await actor(a, "select public.my_referral_code() code"))[0].code;
    expect(first).toBe("kareem");
    expect(again).toBe(first);
    const bCode = (await actor(b, "select public.my_referral_code() code"))[0].code;
    const cCode = (await actor(c, "select public.my_referral_code() code"))[0].code;
    expect(bCode).toBe("mostafa");
    expect(cCode).not.toBe(bCode);
    expect(cCode).toMatch(/^[a-z0-9]{6,20}$/);
  });

  it("never hands out someone else's code and needs a real account", async () => {
    await actor(a, "select public.my_referral_code()");
    await expect(actor(null, "select public.my_referral_code()", "anon")).rejects.toThrow(/permission denied/);
  });
});

describe("redeeming", () => {
  beforeEach(async () => { await actor(a, "select public.my_referral_code()"); });

  it("records a redemption and pays both sides the same amount", async () => {
    const r = (await actor(b, "select public.redeem_referral('kareem') res"))[0].res;
    expect(r.ok).toBe(true);
    expect(r.xp_each).toBe(100);
    const rows = (await db.query("select referrer_id,referred_id,xp_each from public.referrals")).rows;
    expect(rows).toEqual([{ referrer_id: a, referred_id: b, xp_each: 100 }]);
  });

  it("refuses self referral, unknown codes, bad formats, second attempts and old accounts", async () => {
    await expect(actor(a, "select public.redeem_referral('kareem')")).rejects.toThrow(/self_referral/);
    await expect(actor(b, "select public.redeem_referral('nobody')")).rejects.toThrow(/unknown_code/);
    await expect(actor(b, "select public.redeem_referral('no')")).rejects.toThrow(/invalid_code/);
    await actor(b, "select public.redeem_referral('kareem')");
    await expect(actor(b, "select public.redeem_referral('kareem')")).rejects.toThrow(/already_redeemed/);
    await expect(actor(old, "select public.redeem_referral('kareem')")).rejects.toThrow(/too_late/);
  });

  it("stops a referrer at fifty redemptions", async () => {
    await db.exec(`insert into auth.users select ('10000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid from generate_series(1,50) g;
      insert into public.referrals(referrer_id,referred_id,code) select '${a}',('10000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,'kareem' from generate_series(1,50) g;`);
    await expect(actor(c, "select public.redeem_referral('kareem')")).rejects.toThrow(/referral_limit/);
  });
});

describe("collecting the reward", () => {
  let id;
  beforeEach(async () => {
    await actor(a, "select public.my_referral_code()");
    id = (await actor(b, "select public.redeem_referral('kareem') res"))[0].res.referral_id;
  });

  it("shows each side their own pending reward", async () => {
    expect((await actor(a, "select public.my_pending_referral_xp() p"))[0].p.xp).toBe(100);
    expect((await actor(b, "select public.my_pending_referral_xp() p"))[0].p.xp).toBe(100);
    expect((await actor(c, "select public.my_pending_referral_xp() p"))[0].p.xp).toBe(0);
  });

  it("claims one side only, once, and only for the person it belongs to", async () => {
    expect((await actor(c, `select public.claim_referral_xp('${id}') ok`))[0].ok).toBe(false);
    expect((await actor(a, `select public.claim_referral_xp('${id}') ok`))[0].ok).toBe(true);
    expect((await actor(a, `select public.claim_referral_xp('${id}') ok`))[0].ok).toBe(false);
    expect((await actor(a, "select public.my_pending_referral_xp() p"))[0].p.xp).toBe(0);
    expect((await actor(b, "select public.my_pending_referral_xp() p"))[0].p.xp).toBe(100);
    const row = (await db.query("select referrer_claimed,referred_claimed from public.referrals")).rows[0];
    expect(row).toEqual({ referrer_claimed: true, referred_claimed: false });
  });
});

describe("boundaries", () => {
  it("denies every direct table read and write to signed-in users and anon", async () => {
    for (const id of [a, b]) {
      for (const sql of ["select * from public.referral_codes", "select * from public.referrals", `insert into public.referrals(referrer_id,referred_id,code) values('${a}','${b}','kareem')`, "delete from public.referrals"]) {
        await expect(actor(id, sql)).rejects.toThrow(/permission denied/);
      }
    }
    await expect(actor(null, "select * from public.referral_codes", "anon")).rejects.toThrow(/permission denied/);
  });

  it("denies anonymous function calls", async () => {
    for (const fn of ["my_referral_code()", "my_pending_referral_xp()", "redeem_referral('kareem')", "claim_referral_xp('00000000-0000-4000-8000-0000000000ff')"]) {
      await expect(actor(null, `select public.${fn}`, "anon")).rejects.toThrow(/permission denied/);
    }
  });

  it("cascades when an account is deleted", async () => {
    await actor(a, "select public.my_referral_code()");
    await actor(b, "select public.redeem_referral('kareem')");
    await db.query("delete from auth.users where id=$1", [b]);
    expect((await db.query("select * from public.referrals")).rows).toHaveLength(0);
    await db.query("delete from auth.users where id=$1", [a]);
    expect((await db.query("select * from public.referral_codes")).rows).toHaveLength(0);
  });

  it("is safe to run twice", async () => {
    await db.exec(migration);
    await actor(a, "select public.my_referral_code()");
    expect((await db.query("select count(*)::int n from public.referral_codes")).rows[0].n).toBe(1);
  });
});
