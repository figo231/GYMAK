begin;
-- Release 42: the daily encouragement push is default-on with an opt-out.
-- The audience no longer depends on an opt-in row existing. Every account with an
-- active Android device seen in the last 7 days is eligible unless it opted out.
-- Opt-out lives in encouragement_preferences.enabled=false (the switch in settings)
-- and in push_preferences(category='encouragement', enabled=false) (device push off).
-- Sending still stops on its own unless the approved text version and the hash of
-- exactly the four approved texts both match.

create or replace function public.encouragement_opted_out(p_user uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.encouragement_preferences p where p.user_id=p_user and not p.enabled)
     or exists(select 1 from public.push_preferences pp where pp.user_id=p_user and pp.category='encouragement' and not pp.enabled)
$$;
revoke all on function public.encouragement_opted_out(uuid) from public,anon,authenticated;
grant execute on function public.encouragement_opted_out(uuid) to service_role;

-- Read state: default on. `enrolled` stays for older clients (an explicit choice exists).
create or replace function public.my_encouragement() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'sign_in_required'; end if;
 return jsonb_build_object(
  'enabled', not public.encouragement_opted_out(auth.uid()),
  'opted_out', public.encouragement_opted_out(auth.uid()),
  'enrolled', exists(select 1 from public.encouragement_preferences where user_id=auth.uid())
             or exists(select 1 from public.push_preferences where user_id=auth.uid() and category='encouragement'));
end $$;

-- Turning it off records the opt-out. Turning it back on clears both opt-out records
-- and still needs one registered Android install so a send has a device to reach.
create or replace function public.set_my_encouragement(p_enabled boolean,p_device_id text default null,p_expected_user uuid default null) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'sign_in_required'; end if;
 if p_expected_user is distinct from auth.uid() then raise exception 'session_changed'; end if;
 if p_enabled is null then raise exception 'invalid_preference'; end if;
 if p_enabled and not exists(select 1 from public.push_tokens where user_id=auth.uid() and device_id=p_device_id and platform='android' and is_active) then raise exception 'android_device_required'; end if;
 insert into public.encouragement_preferences(user_id,enabled,device_id) values(auth.uid(),p_enabled,case when p_enabled then p_device_id else null end)
 on conflict(user_id) do update set enabled=excluded.enabled,device_id=excluded.device_id,updated_at=now();
 if p_enabled then
  update public.push_preferences set enabled=true where user_id=auth.uid() and category='encouragement';
 else
  update public.encouragement_deliveries set status='skipped',completed_at=now() where user_id=auth.uid() and status='claimed';
 end if;
end $$;

-- Preview uses the same audience as the claim, so the owner sees the real number.
create or replace function public.owner_encouragement_preview() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not public.chat_is_owner() then raise exception 'owner_only'; end if;
 return jsonb_build_object('config',(select to_jsonb(c) from public.encouragement_config c),'messages',(select jsonb_agg(to_jsonb(m) order by id) from public.encouragement_messages m),'eligible_accounts',(select count(distinct t.user_id) from public.push_tokens t where t.is_active and t.platform='android' and t.last_seen>now()-interval '30 days' and not public.encouragement_opted_out(t.user_id)));
end $$;

-- Claim: every eligible account once per local day, newest active device per account.
create or replace function public.claim_encouragement() returns setof public.encouragement_deliveries language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.encouragement_config; wall timestamp; day date; mid smallint;
begin
 select * into c from public.encouragement_config where id=true;
 wall:=clock_timestamp() at time zone 'Africa/Cairo';day:=wall::date;
 if not c.enabled or c.approved_text_version is distinct from 'encouragement-v1' or c.approved_text_hash is distinct from public.encouragement_text_hash() or wall < day+c.local_time or wall >= day+c.local_time+interval '15 minutes' then return; end if;
 select id into mid from public.encouragement_messages order by id offset (extract(doy from day)::int % (select count(*) from public.encouragement_messages)) limit 1;
 return query insert into public.encouragement_deliveries(user_id,local_day,token_id,message_id)
 select s.user_id,day,s.id,mid from (
  select distinct on (t.user_id) t.user_id,t.id from public.push_tokens t
  where t.is_active and t.platform='android' and t.last_seen>now()-interval '30 days'
   and not public.encouragement_opted_out(t.user_id)
   and not exists(select 1 from public.encouragement_deliveries d where d.user_id=t.user_id and d.local_day=day)
  order by t.user_id,t.last_seen desc
 ) s order by s.user_id limit 50
 on conflict(user_id,local_day) do nothing returning *;
end $$;

-- Final authorization lookup immediately before FCM. Same opt-out rule, no stale copies.
create or replace function public.encouragement_send_payload(p_claim uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.encouragement_deliveries;c public.encouragement_config;wall timestamp;result jsonb;
begin
 select * into d from public.encouragement_deliveries where id=p_claim and status='claimed' for update;
 if not found then return null; end if;
 select * into c from public.encouragement_config where id=true;
 wall:=clock_timestamp() at time zone 'Africa/Cairo';
 if not c.enabled or c.approved_text_version is distinct from 'encouragement-v1' or c.approved_text_hash is distinct from public.encouragement_text_hash() or d.claimed_at<now()-interval '2 minutes' or d.local_day<>wall::date or wall<wall::date+c.local_time or wall>=wall::date+c.local_time+interval '15 minutes' or public.encouragement_opted_out(d.user_id) then
 update public.encouragement_deliveries set status='skipped',completed_at=now() where id=p_claim;return null;end if;
 select jsonb_build_object('token',t.token,'title',m.title,'body',m.body,'notificationId',d.id,'collapseKey','encouragement-'||d.local_day::text)
 into result from public.push_tokens t join public.encouragement_messages m on m.id=d.message_id
 where t.id=d.token_id and t.user_id=d.user_id and t.is_active and t.platform='android' and t.last_seen>now()-interval '30 days';
 update public.encouragement_deliveries set status=case when result is null then 'skipped' else 'outcome_unknown' end,completed_at=now() where id=p_claim;
 return result;
end $$;

revoke all on function public.claim_encouragement(),public.encouragement_send_payload(uuid),public.my_encouragement(),public.set_my_encouragement(boolean,text,uuid),public.owner_encouragement_preview() from public,anon,authenticated;
grant execute on function public.my_encouragement(),public.set_my_encouragement(boolean,text,uuid) to authenticated;
grant execute on function public.claim_encouragement(),public.encouragement_send_payload(uuid),public.owner_encouragement_preview() to service_role;

notify pgrst,'reload schema';
commit;
