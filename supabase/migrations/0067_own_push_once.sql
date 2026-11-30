-- own_push_once existed in production but in no migration. Found by the
-- 2026-11-29 read-only schema check; it was already listed in the 2026-11-27
-- snapshot. It is a service-role-only marker table for one-off owner pushes:
-- RLS on, no policy and no anon/authenticated grants, so no client can reach it.
-- Shape exported from production (id text not null, claimed_at timestamptz not
-- null default now(), primary key on id). Idempotent: safe to re-run.
begin;

create table if not exists public.own_push_once (
  id text primary key,
  claimed_at timestamptz not null default now()
);

alter table public.own_push_once enable row level security;

revoke all on public.own_push_once from public, anon, authenticated;
grant all on public.own_push_once to service_role;

commit;
