-- 0074_referrals.sql — referral codes and redemptions.
-- ADDITIVE ONLY: two new tables, four new functions. No existing table, column,
-- policy or function is altered, dropped or rewritten.
--
-- XP is deliberately not granted inside the database: profiles.xp is
-- last-write-wins on client sync, so a server-side bump would be overwritten by
-- the next device push. The server records the redemption; the client applies
-- the reward locally and then claims it with claim_referral_xp().
begin;

create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{6,20}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  referred_id uuid not null unique references auth.users (id) on delete cascade,
  code text not null,
  xp_each integer not null default 100 check (xp_each between 1 and 500),
  referrer_claimed boolean not null default false,
  referred_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint referrals_not_self check (referrer_id <> referred_id)
);

create index if not exists referrals_referrer_idx on public.referrals (referrer_id, created_at);

alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
revoke all on public.referral_codes, public.referrals from public, anon, authenticated;
grant all on public.referral_codes, public.referrals to service_role;

-- The caller's own code, created once and then stable. Built from the username
-- when it is usable, otherwise from a hash of the account id, with a numeric
-- suffix when the name is already taken.
create or replace function public.my_referral_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  existing text;
  base text;
  candidate text;
  n int := 0;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select rc.code into existing from public.referral_codes rc where rc.user_id = uid;
  if existing is not null then return existing; end if;
  select lower(regexp_replace(coalesce(nullif(p.username, ''), ''), '[^a-zA-Z0-9]', '', 'g')) into base
    from public.profiles p where p.id = uid;
  base := left(coalesce(nullif(base, ''), 'gymak'), 12);
  if char_length(base) < 6 then base := base || substr(md5(uid::text), 1, 6); end if;
  loop
    candidate := case when n = 0 then base else left(base, 12) || n::text end;
    exit when not exists (select 1 from public.referral_codes where code = candidate);
    n := n + 1;
    if n > 50 then candidate := 'g' || substr(md5(random()::text || uid::text), 1, 10); exit; end if;
  end loop;
  insert into public.referral_codes (user_id, code) values (uid, candidate)
    on conflict (user_id) do nothing;
  select rc.code into candidate from public.referral_codes rc where rc.user_id = uid;
  return candidate;
end;
$$;

-- Record a redemption. The account must be real and no older than 30 days, one
-- redemption per account, no self referral, and a referrer is capped at 50.
create or replace function public.redeem_referral(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ref uuid;
  member date;
  code_clean text;
  xp int := 100;
  row_id uuid;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  code_clean := lower(btrim(coalesce(p_code, '')));
  if code_clean !~ '^[a-z0-9]{6,20}$' then raise exception 'invalid_code'; end if;
  select rc.user_id into ref from public.referral_codes rc where rc.code = code_clean;
  if ref is null then raise exception 'unknown_code'; end if;
  if ref = uid then raise exception 'self_referral'; end if;
  select p.member_since into member from public.profiles p where p.id = uid;
  if member is null then raise exception 'no_profile'; end if;
  if member < current_date - 30 then raise exception 'too_late'; end if;
  if (select count(*) from public.referrals r where r.referrer_id = ref) >= 50 then
    raise exception 'referral_limit';
  end if;
  insert into public.referrals (referrer_id, referred_id, code, xp_each)
    values (ref, uid, code_clean, xp)
    on conflict (referred_id) do nothing
    returning id into row_id;
  if row_id is null then raise exception 'already_redeemed'; end if;
  return jsonb_build_object('ok', true, 'xp_each', xp, 'referral_id', row_id);
end;
$$;

-- What the caller still has to collect, on either side of a referral.
create or replace function public.my_pending_referral_xp()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  total int;
  ids jsonb;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select coalesce(sum(r.xp_each), 0), coalesce(jsonb_agg(r.id), '[]'::jsonb) into total, ids
    from public.referrals r
    where (r.referrer_id = uid and not r.referrer_claimed)
       or (r.referred_id = uid and not r.referred_claimed);
  return jsonb_build_object('xp', total, 'ids', ids);
end;
$$;

-- Mark the caller's side collected. Only their own side, only once.
create or replace function public.claim_referral_xp(p_referral uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  touched int;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  update public.referrals r set referrer_claimed = true
    where r.id = p_referral and r.referrer_id = uid and not r.referrer_claimed;
  get diagnostics touched = row_count;
  if touched = 0 then
    update public.referrals r set referred_claimed = true
      where r.id = p_referral and r.referred_id = uid and not r.referred_claimed;
    get diagnostics touched = row_count;
  end if;
  return touched > 0;
end;
$$;

revoke all on function public.my_referral_code(), public.redeem_referral(text), public.my_pending_referral_xp(), public.claim_referral_xp(uuid) from public, anon, authenticated;
grant execute on function public.my_referral_code(), public.redeem_referral(text), public.my_pending_referral_xp(), public.claim_referral_xp(uuid) to authenticated;

commit;
