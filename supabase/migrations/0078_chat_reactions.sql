-- 0078_chat_reactions.sql
-- One reaction per account per message, from a fixed small set. A reaction is
-- not a message: it never inserts into chat_messages, never changes seq, never
-- pushes and never edits what the author wrote. Requires 0024, 0027. Safe to re-run.

begin;

create table if not exists public.chat_message_reactions (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','👍','😂','😮','😢','🙏')),
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
create index if not exists chat_message_reactions_thread on public.chat_message_reactions(conversation_id, message_id);
alter table public.chat_message_reactions enable row level security;
revoke all on public.chat_message_reactions from public,anon,authenticated;
grant all on public.chat_message_reactions to service_role;

-- Every reaction on one message, as the caller should see it: a count and
-- whether the caller is one of the reactors.
create or replace function public.chat_reaction_chips(p_message uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('emoji', t.emoji, 'count', t.n, 'mine', t.mine) order by t.n desc, t.emoji), '[]'::jsonb)
  from (
    select r.emoji, count(*)::int n, bool_or(r.user_id = p_me) mine
    from public.chat_message_reactions r where r.message_id = p_message group by r.emoji
  ) t;
$$;

create or replace function public.chat_react_v1(p_conversation uuid, p_message uuid, p_emoji text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode = '42501'; end if;
  if p_conversation is null or p_message is null then raise exception 'invalid_reaction'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  if not exists(select 1 from public.chat_messages where id = p_message and conversation_id = p_conversation) then
    raise exception 'invalid_reaction_target';
  end if;
  if p_emoji is null or p_emoji = '' then
    delete from public.chat_message_reactions where user_id = v_me and message_id = p_message;
  else
    if p_emoji not in ('❤️','👍','😂','😮','😢','🙏') then raise exception 'invalid_reaction'; end if;
    insert into public.chat_message_reactions(user_id, message_id, conversation_id, emoji)
      values(v_me, p_message, p_conversation, p_emoji)
      on conflict(user_id, message_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
  return public.chat_reaction_chips(p_message, v_me);
end $$;

create or replace function public.chat_reactions_list_v1(p_conversation uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if not exists(select 1 from public.chat_conversations where id = p_conversation and v_me in (client_id, professional_id)) then
    raise exception 'chat_not_allowed' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('message_id', m.message_id, 'chips', public.chat_reaction_chips(m.message_id, v_me)))
    from (select distinct message_id from public.chat_message_reactions where conversation_id = p_conversation) m
  ), '[]'::jsonb);
end $$;

revoke all on function public.chat_reaction_chips(uuid,uuid),public.chat_react_v1(uuid,uuid,text),public.chat_reactions_list_v1(uuid) from public,anon,authenticated;
grant execute on function public.chat_react_v1(uuid,uuid,text),public.chat_reactions_list_v1(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
