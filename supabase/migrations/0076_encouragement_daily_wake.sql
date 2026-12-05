begin;
-- Release 42: the daily runner. Same shape as 0048's chat wake: the secret lives in
-- Vault and only this definer function can read it, so no secret sits in cron.job.
create or replace function public.encouragement_daily_wake() returns void language plpgsql security definer set search_path='' as $$
declare secret text;
begin
 if not exists(select 1 from public.encouragement_config where id and enabled) then return; end if;
 select decrypted_secret into secret from vault.decrypted_secrets where name='gymak_encouragement_runner' limit 1;
 if secret is null then raise exception 'encouragement_secret_missing'; end if;
 perform net.http_post(url:='https://ybkeshztehjeoeonpkih.supabase.co/functions/v1/send-encouragement',headers:=jsonb_build_object('Content-Type','application/json','x-encouragement-secret',secret),body:='{}'::jsonb,timeout_milliseconds:=15000);
exception when others then raise warning 'encouragement_wake_failed';
end $$;
revoke all on function public.encouragement_daily_wake() from public,anon,authenticated;
-- 12:00 Cairo is 10:00 UTC in winter and 11:00 UTC in summer. The claim itself only
-- proceeds inside the 12:00-12:15 Cairo window, so the fire that does not match does nothing.
select cron.schedule('gymak-encouragement-daily','0 10,11 * * *','select public.encouragement_daily_wake()');
commit;
-- Applied to production on 2026-12-05 together with the owner-approved activation:
-- approved_text_version='encouragement-v1', approved_text_hash=encouragement_text_hash(),
-- enabled=true. Those are approval acts, not schema, so they are not in this file.
