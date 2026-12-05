-- 0077: the encouragement daily wake must land at 12:00 Cairo in both UTC offsets.
-- The job was created on 2026-12-05 with '0 10,11 * * *', which is 12:00 only in winter (UTC+2);
-- in summer (UTC+3) those fire at 13:00 and 14:00. '0 9,10 * * *' covers both offsets:
--   summer (UTC+3): 09:00Z = 12:00 Cairo sends, 10:00Z = 13:00 is a no-op
--   winter (UTC+2): 09:00Z = 11:00 is a no-op, 10:00Z = 12:00 Cairo sends
-- The no-op is guaranteed by public.claim_encouragement(), which returns nothing unless the
-- Africa/Cairo wall clock is inside [local_time, local_time + 15 minutes), so an early fire
-- cannot claim the day. encouragement_send_payload() re-checks the same window before FCM.
-- Approved by Kareem via Main, 09:49 and 11:29 on 2026-12-05.
do $$
declare j bigint;
begin
  select jobid into j from cron.job where jobname = 'gymak-encouragement-daily';
  if j is null then
    raise exception 'gymak-encouragement-daily job not found';
  end if;
  perform cron.alter_job(j, '0 9,10 * * *');
  if not exists (select 1 from cron.job where jobid = j and schedule = '0 9,10 * * *' and active) then
    raise exception 'schedule did not change';
  end if;
end $$;
