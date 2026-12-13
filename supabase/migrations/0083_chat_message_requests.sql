-- Message requests for brand new direct conversations between two members.
-- Existing threads keep request_state 'accepted' from the default, so nothing
-- already working changes and no request is created retroactively. Coach,
-- doctor and support threads never go pending. A pending request carries no
-- push and no unread count, and declining is silent to the sender.
begin;
alter table public.chat_conversations add column if not exists request_state text not null default 'accepted';
alter table public.chat_conversations add column if not exists requested_by uuid;
alter table public.chat_conversations drop constraint if exists chat_conversations_request_state_check;
alter table public.chat_conversations add constraint chat_conversations_request_state_check check (request_state in ('pending','accepted','declined'));

create or replace function public.chat_request_state_before_insert() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.kind = 'direct' and new.request_state = 'accepted' and new.requested_by is null
     and public.chat_role_for(new.client_id) = 'user' and public.chat_role_for(new.professional_id) = 'user'
     and not exists (
       select 1 from public.chat_conversations c
        where c.id <> new.id
          and least(c.client_id, c.professional_id) = least(new.client_id, new.professional_id)
          and greatest(c.client_id, c.professional_id) = greatest(new.client_id, new.professional_id)
     ) then
    new.request_state := 'pending';
    new.requested_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists chat_conversations_request_state on public.chat_conversations;
create trigger chat_conversations_request_state before insert on public.chat_conversations
for each row execute function public.chat_request_state_before_insert();

create or replace function public.chat_request_answer_v1(p_conversation uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.chat_conversations;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode='42501'; end if;
  select * into c from public.chat_conversations where id = p_conversation for update;
  if c.id is null or auth.uid() not in (c.client_id, c.professional_id) then raise exception 'invalid_request_target'; end if;
  if c.request_state <> 'pending' then raise exception 'request_not_pending'; end if;
  if c.requested_by = auth.uid() then raise exception 'not_recipient'; end if;
  update public.chat_conversations
     set request_state = case when p_accept then 'accepted' else 'declined' end
   where id = p_conversation;
  return jsonb_build_object('conversation_id', p_conversation, 'state', case when p_accept then 'accepted' else 'declined' end);
end $$;
revoke all on function public.chat_request_answer_v1(uuid,boolean) from public,anon;
grant execute on function public.chat_request_answer_v1(uuid,boolean) to authenticated;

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
 -- A request that is not accepted never reaches the phone: pending is obvious,
 -- and a declined request must not push either, including a row that was
 -- already queued before the decline.
 if c.request_state<>'accepted' then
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

create or replace function public.chat_inbox_v6(p_only uuid default null,p_before_at timestamptz default null,p_before_id uuid default null,p_search text default '') returns table(id uuid,kind text,peer_id uuid,peer_label text,peer_role text,my_read_seq bigint,request_state text,requested_by uuid,last_message_at timestamptz,unread bigint,writable boolean,blocked boolean,preview text,verified boolean,is_developer boolean) language plpgsql stable security definer set search_path='' as $$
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
 and (p_only is null or c.id=p_only)
 and (p_before_at is null or (coalesce(c.last_message_at,c.created_at),c.id)<(p_before_at,p_before_id))
 and (coalesce(p_search,'')='' or position(lower(ltrim(btrim(p_search),'@')) in lower(coalesce((select p.username from public.profiles p where p.id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end),'')))>0 or position(lower(btrim(p_search)) in lower(coalesce((select nullif(cp.display_name,'') from public.chat_profiles cp where cp.user_id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end and cp.visible), (select coalesce(nullif(p.name,''),nullif(p.username,'')) from public.profiles p where p.id=case when c.client_id=auth.uid() then c.professional_id else c.client_id end),case when c.client_id=auth.uid() then c.professional_label else c.client_label end)))>0)
 order by coalesce(c.last_message_at,c.created_at) desc,c.id desc limit 50;
end $$;;;

grant execute on function public.chat_inbox_v6(uuid,timestamptz,uuid,text) to authenticated;
grant execute on function public.chat_push_claim_v1() to service_role;
commit;
