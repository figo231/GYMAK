-- 0087_chat_thread_delete.sql
-- «امسح المحادثة»: take one conversation out of the caller's own inbox.
-- Built on the 0077 per-account pattern (chat_thread_mutes / chat_message_hides):
--   * chat_thread_deletes holds one row per (account, conversation) and the
--     highest message seq that account had when it deleted the thread.
--   * Nothing is deleted from chat_messages, so the other participant keeps
--     every message, and the caller can still open the thread by id (a push,
--     a message-search hit, a direct link). Only the inbox list hides it.
--   * The thread comes back on its own as soon as a message newer than
--     hidden_through_seq exists. That is the expected behaviour, not a bug.
--   * Read state, unread counts, role labels, request/declined state, mute and
--     block are untouched: the row is a hide marker, never a write to the
--     conversation or to a message.
-- chat_inbox_v7 is the only inbox change. v3..v6 keep their exact shape, so an
-- installed APK that still calls one of them behaves as it does today.
-- Requires 0019, 0024, 0027, 0077, 0079, 0080, 0083. Safe to re-run.

begin;

-- ------------------------------------------------------- delete for me: thread
create table if not exists public.chat_thread_deletes (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  hidden_through_seq bigint not null default 0,
  deleted_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);
alter table public.chat_thread_deletes enable row level security;
revoke all on public.chat_thread_deletes from public,anon,authenticated;
grant all on public.chat_thread_deletes to service_role;

comment on table public.chat_thread_deletes is
  'One row per account that removed a conversation from its own inbox. hidden_through_seq is the highest chat_messages.seq that existed at that moment; any newer message makes the thread show again. No message is ever deleted.';

create or replace function public.chat_thread_delete_v1(p_conversation uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_seq bigint;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode = '42501'; end if;
  if p_conversation is null then raise exception 'invalid_delete_thread'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  -- Everything written so far stays hidden; anything later brings the thread
  -- back. A conversation with no messages hides through 0, so its first
  -- message restores it too.
  select coalesce(max(m.seq), 0) into v_seq from public.chat_messages m where m.conversation_id = p_conversation;
  insert into public.chat_thread_deletes(user_id, conversation_id, hidden_through_seq, deleted_at)
    values(v_me, p_conversation, v_seq, now())
    on conflict(user_id, conversation_id) do update
      set hidden_through_seq = greatest(public.chat_thread_deletes.hidden_through_seq, excluded.hidden_through_seq),
          deleted_at = now();
  return jsonb_build_object('conversation_id', p_conversation, 'hidden_through_seq', v_seq, 'deleted', true);
end $$;

revoke all on function public.chat_thread_delete_v1(uuid) from public,anon,authenticated;
grant execute on function public.chat_thread_delete_v1(uuid) to authenticated;

-- ------------------------------------------------------------- inbox v7
-- Byte-for-byte the 0083 chat_inbox_v6 body with one extra condition: a thread
-- the caller removed stays out of the list until a newer message exists. A
-- single-thread read (p_only) still answers, so a push tap, a search hit or a
-- direct link opens the conversation instead of an error.
create or replace function public.chat_inbox_v7(p_only uuid default null,p_before_at timestamptz default null,p_before_id uuid default null,p_search text default '') returns table(id uuid,kind text,peer_id uuid,peer_label text,peer_role text,my_read_seq bigint,request_state text,requested_by uuid,last_message_at timestamptz,unread bigint,writable boolean,blocked boolean,preview text,verified boolean,is_developer boolean) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode='42501';end if;
 if char_length(coalesce(p_search,''))>80 or (p_before_at is null)<>(p_before_id is null) then raise exception 'invalid_cursor';end if;
 return query select c.id,c.kind,case when c.client_id=auth.uid() then c.professional_id else c.client_id end,
 coalesce((select nullif(cp.display_name,'') from public.chat_profiles cp where cp.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and cp.visible), (select coalesce(nullif(p.name,''),nullif(p.username,'')) from public.profiles p where p.id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end),case when c.client_id=auth.uid() then c.professional_label else c.client_label end),case when exists(select 1 from public.admin_users a where a.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and a.role='super_admin') then 'support' else public.chat_role_for(case when c.client_id=auth.uid() then c.professional_id else c.client_id end) end,case when c.client_id=auth.uid() then c.client_read_seq else c.professional_read_seq end,c.request_state,c.requested_by,coalesce(c.last_message_at,c.created_at),
 case when c.request_state='pending' then 0::bigint else (select count(*) from public.chat_messages m where m.conversation_id=c.id and m.author_id<>auth.uid() and m.seq>case when c.client_id=auth.uid() then c.client_read_seq else c.professional_read_seq end) end,
 public.chat_link_active_v2(c.client_id,c.professional_id,c.kind) and not public.chat_blocked_between(c.client_id,c.professional_id),public.chat_blocked_between(c.client_id,c.professional_id),
 (select left(m.body,120) from public.chat_messages m where m.conversation_id=c.id order by m.seq desc limit 1),
 exists(select 1 from public.chat_verifications v where v.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end) or exists(select 1 from public.admin_users a where a.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and a.role='super_admin'),
 exists(select 1 from public.admin_users a where a.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and a.role='super_admin')
 from public.chat_conversations c where auth.uid() in(c.client_id,c.professional_id)
 and not (c.request_state='declined' and c.requested_by is distinct from auth.uid())
 and (p_only is not null or not exists (select 1 from public.chat_thread_deletes d where d.user_id=auth.uid() and d.conversation_id=c.id and not exists (select 1 from public.chat_messages nm where nm.conversation_id=c.id and nm.seq>d.hidden_through_seq)))
 and (p_only is null or c.id=p_only)
 and (p_before_at is null or (coalesce(c.last_message_at,c.created_at),c.id)<(p_before_at,p_before_id))
 and (coalesce(p_search,'')='' or position(lower(ltrim(btrim(p_search),'@')) in lower(coalesce((select p.username from public.profiles p where p.id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end),'')))>0 or position(lower(btrim(p_search)) in lower(coalesce((select nullif(cp.display_name,'') from public.chat_profiles cp where cp.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and cp.visible), (select coalesce(nullif(p.name,''),nullif(p.username,'')) from public.profiles p where p.id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end),case when c.client_id=auth.uid() then c.professional_label else c.client_label end)))>0)
 order by coalesce(c.last_message_at,c.created_at) desc,c.id desc limit 50;
end $$;

revoke all on function public.chat_inbox_v7(uuid,timestamptz,uuid,text) from public,anon;
grant execute on function public.chat_inbox_v7(uuid,timestamptz,uuid,text) to authenticated;

notify pgrst, 'reload schema';

commit;
