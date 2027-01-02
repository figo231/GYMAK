-- 0090_security_audit_20270102.sql
-- Fixes the findings confirmed by the 2027-01-02 security audit.
-- Additive and idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. is_admin() no longer answers about anyone but the caller.
-- The old body answered "is <uid> an admin?" for any uid, so every signed-in
-- user could probe other accounts (an admin oracle). The policies that call it
-- always pass auth.uid(), so they keep working; a caller passing someone
-- else's id now just gets their own answer.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid());
$$;
revoke all on function public.is_admin(uuid) from public, anon;
grant execute on function public.is_admin(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Coach invites are bound to an account id, not to an email string.
-- An invite used to be accepted by whoever's account carried the typed email
-- (auth.jwt() ->> 'email'), and an email claim is not proof of ownership. The
-- invite now records the trainee's account when it is created, and only that
-- account can accept it. The coach's insert goes through
-- invite_trainee_by_email(), which resolves the email to an existing account.
-- ---------------------------------------------------------------------------
create or replace function public.invite_trainee_by_email(p_email text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_trainee uuid;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  if v_email = '' or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email' using errcode = 'P0001';
  end if;
  if not public.is_coach(v_me) then
    raise exception 'not_a_coach' using errcode = 'P0001';
  end if;

  select u.id into v_trainee from auth.users u where lower(u.email) = v_email limit 1;
  if v_trainee is null then
    raise exception 'no_account_for_email' using errcode = 'P0001';
  end if;
  if v_trainee = v_me then
    raise exception 'cannot_invite_self' using errcode = 'P0001';
  end if;

  insert into public.coach_links (coach_id, coach_email, trainee_email, trainee_id, status)
  values (v_me, (select lower(u.email) from auth.users u where u.id = v_me), v_email, v_trainee, 'pending')
  on conflict (coach_id, trainee_email) do update
    set status = 'pending', trainee_id = excluded.trainee_id, coach_email = excluded.coach_email
  returning id into v_id;

  return v_id;
end $$;
revoke all on function public.invite_trainee_by_email(text) from public, anon;
grant execute on function public.invite_trainee_by_email(text) to authenticated;

-- Direct inserts are no longer a way in: an invite must name the trainee's
-- account, and the invite helper above is the only supported path.
drop policy if exists "coach_links: coach invite" on public.coach_links;

drop policy if exists "coach_links: trainee respond" on public.coach_links;
create policy "coach_links: trainee respond" on public.coach_links for update to authenticated
  using (trainee_id = auth.uid() and status = 'pending')
  with check (trainee_id = auth.uid() and status in ('active','revoked'));

-- The trainee reads invites addressed to their account, not to their email.
drop policy if exists "coach_links: trainee read" on public.coach_links;
create policy "coach_links: trainee read" on public.coach_links for select to authenticated
  using (trainee_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3. Admin broadcast rate limit is consumed atomically.
-- The edge function used to read the counter, compare it and then write it
-- back, so parallel sends all passed the check. This does the check and the
-- increment in one statement; only a caller that won the increment is allowed.
-- ---------------------------------------------------------------------------
create or replace function public.consume_admin_send_quota(p_admin uuid, p_limit int, p_window timestamptz)
returns table (allowed boolean, send_count int)
language plpgsql security definer set search_path = public as $$
declare
  v_count int;
begin
  insert into public.admin_rate_limits (admin_id, window_start, send_count)
  values (p_admin, p_window, 1)
  on conflict (admin_id, window_start) do update
    set send_count = public.admin_rate_limits.send_count + 1
    where public.admin_rate_limits.send_count < p_limit
  returning public.admin_rate_limits.send_count into v_count;

  if v_count is null then
    select r.send_count into v_count
      from public.admin_rate_limits r
     where r.admin_id = p_admin and r.window_start = p_window;
    return query select false, coalesce(v_count, p_limit);
  end if;

  return query select true, v_count;
end $$;
revoke all on function public.consume_admin_send_quota(uuid, int, timestamptz) from public, anon, authenticated;
grant execute on function public.consume_admin_send_quota(uuid, int, timestamptz) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Feedback rows can only be answered, never rewritten.
-- Admins keep the reply workflow (status, reply text, replied_at) but lose the
-- ability to edit the reporter's own words, contact or author.
-- ---------------------------------------------------------------------------
revoke update on public.feedback from authenticated;
grant update (status, admin_reply, replied_at) on public.feedback to authenticated;

-- ---------------------------------------------------------------------------
-- 5. The avatar bucket is bounded on the server.
-- Uploads were only limited by the client. The bucket now caps size and type
-- itself, so any client that talks to Storage directly hits the same wall.
-- ---------------------------------------------------------------------------
-- Production never had this bucket: 0003's storage half did not land there, so
-- profile uploads have always fallen back to the local path. Create it if it is
-- missing and set the limits either way. Uploads stay governed by the
-- storage.objects policies, which this migration does not add or change.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
   set file_size_limit = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
