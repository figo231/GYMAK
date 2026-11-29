// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const sql = readFileSync("supabase/migrations/0067_own_push_once.sql", "utf8");
let db;
beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
});
afterAll(async () => { await db.close(); });

describe("own_push_once migration (schema parity with production)", () => {
  it("is idempotent and creates the production shape", async () => {
    await db.exec(sql);
    await db.exec(sql);
    const cols = (await db.query(
      "select column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema='public' and table_name='own_push_once' order by ordinal_position"
    )).rows;
    expect(cols.map((c) => c.column_name)).toEqual(["id", "claimed_at"]);
    expect(cols[0]).toMatchObject({ data_type: "text", is_nullable: "NO" });
    expect(cols[1]).toMatchObject({ data_type: "timestamp with time zone", is_nullable: "NO" });
    expect(String(cols[1].column_default)).toMatch(/now\(\)/);
    const pk = (await db.query(
      "select pg_get_constraintdef(oid) as def from pg_constraint where conrelid='public.own_push_once'::regclass and contype='p'"
    )).rows;
    expect(pk).toHaveLength(1);
    expect(pk[0].def).toContain("PRIMARY KEY (id)");
  });

  it("stays closed to clients: RLS on, no policy, no anon/authenticated grants", async () => {
    const rls = (await db.query("select relrowsecurity from pg_class where oid='public.own_push_once'::regclass")).rows[0];
    expect(rls.relrowsecurity).toBe(true);
    const pol = (await db.query("select count(*)::int as n from pg_policy where polrelid='public.own_push_once'::regclass")).rows[0];
    expect(pol.n).toBe(0);
    const g = (await db.query(
      "select count(*)::int as n from information_schema.role_table_grants where table_schema='public' and table_name='own_push_once' and grantee in ('anon','authenticated')"
    )).rows[0];
    expect(g.n).toBe(0);
    await db.exec("begin; set local role authenticated");
    await expect(db.query("select * from public.own_push_once")).rejects.toThrow(/permission denied/);
    await db.exec("rollback");
  });
});
