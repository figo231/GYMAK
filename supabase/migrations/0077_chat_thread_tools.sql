-- 0077_chat_thread_tools.sql
-- Four thread-level tools on top of 0024/0027/0037/0046:
--   * reply-quote (nullable reply_to + chat_send_v3)
--   * per-user mute of one conversation, honoured before a push is sent
--   * delete-for-me (hide a message from one account's own view only)
--   * the chat push claim now names the conversation so a tap can open the thread
-- Everything here is additive. chat_send_v2 keeps its exact three-argument
-- signature for older APKs: a fourth defaulted argument on the same name would
-- make a three-argument call ambiguous, so the reply variant is a new function.
-- Requires 0019, 0024, 0027, 0037, 0046. Safe to re-run.

begin;

-- ---------------------------------------------------------------- reply-quote
alter table public.chat_messages add column if not exists reply_to uuid
  references public.chat_messages(id) on delete set null;

comment on column public.chat_messages.reply_to is
  'Message this one quotes inside the same conversation. Null for a plain message; the quoted row is never modified or removed by the quote.';

create or replace function public.chat_send_v3(p_conversation_id uuid, p_body text, p_client_id uuid, p_reply_to uuid default null)
returns setof public.chat_messages language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_c public.chat_conversations; v_m public.chat_messages; v_body text := btrim(p_body);
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode = '42501'; end if;
  select * into v_c from public.chat_conversations where id = p_conversation_id and v_me in (client_id, professional_id);
  if not found then raise exception 'chat_not_allowed' using errcode = '42501'; end if;
  if public.chat_blocked_between(v_c.client_id, v_c.professional_id) then
    raise exception 'chat_blocked' using errcode = '42501';
  end if;
  if p_client_id is null or v_body is null or char_length(v_body) not between 1 and 2000 then raise exception 'invalid_message'; end if;
  -- A quote can only point at a message of this same conversation. The quoted
  -- row itself is read, never written, and its author keeps owning it.
  if p_reply_to is not null and not exists (
    select 1 from public.chat_messages q where q.id = p_reply_to and q.conversation_id = p_conversation_id
  ) then raise exception 'invalid_reply_target'; end if;
  perform pg_advisory_xact_lock(hashtext(v_me::text));
  select * into v_m from public.chat_messages where author_id = v_me and client_id = p_client_id;
  if found then
    if v_m.conversation_id <> p_conversation_id or v_m.body <> v_body or v_m.reply_to is distinct from p_reply_to then
      raise exception 'idempotency_conflict';
    end if;
    return next v_m; return;
  end if;
  if not public.chat_link_active_v2(v_c.client_id, v_c.professional_id, v_c.kind) then
    raise exception 'chat_read_only' using errcode = '42501';
  end if;
  if (select count(*) from public.chat_messages where author_id = v_me and created_at > now() - interval '1 minute') >= 20
    or (select count(*) from public.chat_messages where author_id = v_me and created_at > now() - interval '1 day') >= 300 then
    raise exception 'chat_rate_limited';
  end if;
  insert into public.chat_messages(conversation_id, author_id, client_id, body, reply_to)
    values(p_conversation_id, v_me, p_client_id, v_body, p_reply_to) returning * into v_m;
  update public.chat_conversations set last_message_at = v_m.created_at where id = p_conversation_id;
  return next v_m;
end $$;

revoke all on function public.chat_send_v3(uuid,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.chat_send_v3(uuid,text,uuid,uuid) to authenticated;

-- --------------------------------------------------------------------- mute
-- One row per (account, conversation). Absence of a row means not muted, so a
-- mute never changes what either side can read or send.
create table if not exists public.chat_thread_mutes (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  muted_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);
alter table public.chat_thread_mutes enable row level security;
revoke all on public.chat_thread_mutes from public,anon,authenticated;
grant all on public.chat_thread_mutes to service_role;

create or replace function public.chat_mute_set_v1(p_conversation uuid, p_muted boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode = '42501'; end if;
  if p_muted is null or p_conversation is null then raise exception 'invalid_mute'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  if p_muted then
    insert into public.chat_thread_mutes(user_id, conversation_id) values(v_me, p_conversation)
      on conflict(user_id, conversation_id) do update set muted_at = now();
  else
    delete from public.chat_thread_mutes where user_id = v_me and conversation_id = p_conversation;
  end if;
  return p_muted;
end $$;

create or replace function public.chat_mute_list_v1() returns uuid[]
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  return coalesce((select array_agg(conversation_id) from public.chat_thread_mutes where user_id = auth.uid()), '{}'::uuid[]);
end $$;

revoke all on function public.chat_mute_set_v1(uuid,boolean),public.chat_mute_list_v1() from public,anon,authenticated;
grant execute on function public.chat_mute_set_v1(uuid,boolean),public.chat_mute_list_v1() to authenticated;

-- ------------------------------------------------------------ delete-for-me
-- The row stays for the other participant and for the service; only this
-- account stops showing it. Never a delete of chat_messages.
create table if not exists public.chat_message_hides (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
create index if not exists chat_message_hides_thread on public.chat_message_hides(user_id, conversation_id);
alter table public.chat_message_hides enable row level security;
revoke all on public.chat_message_hides from public,anon,authenticated;
grant all on public.chat_message_hides to service_role;

create or replace function public.chat_hide_message_v1(p_conversation uuid, p_message uuid, p_hide boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode = '42501'; end if;
  if p_hide is null or p_conversation is null or p_message is null then raise exception 'invalid_hide'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  if not exists(select 1 from public.chat_messages where id = p_message and conversation_id = p_conversation) then
    raise exception 'invalid_hide_target';
  end if;
  if p_hide then
    insert into public.chat_message_hides(user_id, message_id, conversation_id) values(v_me, p_message, p_conversation)
      on conflict(user_id, message_id) do nothing;
  else
    delete from public.chat_message_hides where user_id = v_me and message_id = p_message;
  end if;
  return p_hide;
end $$;

create or replace function public.chat_hide_list_v1(p_conversation uuid) returns uuid[]
language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  return coalesce((select array_agg(message_id) from public.chat_message_hides where user_id = v_me and conversation_id = p_conversation), '{}'::uuid[]);
end $$;

revoke all on function public.chat_hide_message_v1(uuid,uuid,boolean),public.chat_hide_list_v1(uuid) from public,anon,authenticated;
grant execute on function public.chat_hide_message_v1(uuid,uuid,boolean),public.chat_hide_list_v1(uuid) to authenticated;

-- ------------------------------------------------------- push: mute + thread
-- Same enqueue as 0046, minus a recipient who muted this conversation: no queue
-- row is written at all, so nothing can be delivered later for that message.
create or replace function public.chat_push_enqueue_v1() returns trigger language plpgsql security definer set search_path = '' as $$
declare c public.chat_conversations; recipient uuid;
begin
 if not exists(select 1 from public.chat_push_control where id and enabled) then return new;end if;
 select * into c from public.chat_conversations where id=new.conversation_id;
 if new.author_id=c.client_id then recipient:=c.professional_id;
 elsif new.author_id=c.professional_id then recipient:=c.client_id;
 else return new;end if;
 if public.chat_blocked_between(new.author_id,recipient) then return new;end if;
 if exists(select 1 from public.chat_thread_mutes where user_id=recipient and conversation_id=new.conversation_id) then return new;end if;
 insert into public.chat_push_queue(message_id,recipient_id,token_id)
 select new.id,recipient,t.id from public.push_tokens t
 where t.user_id=recipient and t.is_active and t.platform='android' and t.last_seen>now()-interval '30 days'
 on conflict do nothing;
 return new;
end $$;

-- Same claim as 0046, plus the mute re-check at delivery time and the
-- conversation id so the app can open the right thread. Still no message text
-- for doctor/coach chats, and the id alone is not a preview.
create or replace function public.chat_push_claim_v1() returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.chat_push_queue; c public.chat_conversations; m public.chat_messages; t public.push_tokens; preview text;
begin
 if not exists(select 1 from public.chat_push_control where id and enabled) then return null;end if;
 select * into q from public.chat_push_queue where state='pending' order by created_at,id for update skip locked limit 1;
 if not found then return null;end if;
 select * into m from public.chat_messages where id=q.message_id;
 select * into c from public.chat_conversations where id=m.conversation_id;
 select * into t from public.push_tokens where id=q.token_id;
 if m.id is null or c.id is null or t.id is null or not t.is_active or t.user_id<>q.recipient_id
 or q.recipient_id not in(c.client_id,c.professional_id) or m.author_id=q.recipient_id
 or public.chat_blocked_between(m.author_id,q.recipient_id) or q.created_at<now()-interval '15 minutes'
 or t.last_seen<now()-interval '30 days' then
  update public.chat_push_queue set state='skipped',finished_at=now() where id=q.id;return jsonb_build_object('skipped',true);
 end if;
 if exists(select 1 from public.chat_thread_mutes where user_id=q.recipient_id and conversation_id=c.id) then
  update public.chat_push_queue set state='skipped',finished_at=now() where id=q.id;return jsonb_build_object('skipped',true);
 end if;
 update public.chat_push_queue set state='outcome_unknown',claimed_at=now() where id=q.id;
 -- Explicit recipient opt-in only for direct member chats. Health/professional
 -- chats stay generic even if kind is direct or a participant changed role.
 if c.kind='direct' and coalesce(to_jsonb(m)->>'photo_id','')='' and public.chat_role_for(c.client_id) not in('doctor','coach') and public.chat_role_for(c.professional_id) not in('doctor','coach')
 and exists(select 1 from public.chat_push_preferences where user_id=q.recipient_id and show_preview)
 then preview:=left(regexp_replace(m.body,'[[:cntrl:]]',' ','g'),120);end if;
 return jsonb_strip_nulls(jsonb_build_object('delivery_id',q.id,'token',t.token,'language',t.language,'preview',preview,'conversation_id',c.id));
end $$;

revoke all on function public.chat_push_enqueue_v1(),public.chat_push_claim_v1() from public,anon,authenticated;
grant execute on function public.chat_push_claim_v1() to service_role;

notify pgrst, 'reload schema';

commit;
