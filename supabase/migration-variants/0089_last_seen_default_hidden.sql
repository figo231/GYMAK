-- Presence for the chat header, and starring a message.
-- NOT applied anywhere yet: this file is the proposal, held for approval.
--
-- Presence is deliberately cheap: the client may call chat_touch_presence at
-- most once a minute, and the function refuses to write again inside that
-- window, so a busy app costs at most one row update per user per minute.
begin;

alter table public.profiles add column if not exists last_seen_at timestamptz;
-- DEFAULT VISIBILITY - the owner picks one and only this line changes.
--   variant A (default true):  last seen is visible until a member turns it off.
--   variant B (default false): nobody's last seen is visible until they turn it on.
-- This file is variant B (default false), the alternate of supabase/migrations/0089_chat_presence_and_stars.sql.
-- Copy it over that file if the owner wants last seen hidden by default. Apply exactly one of the two.
alter table public.profiles add column if not exists last_seen_visible boolean not null default false;

-- Records that I am here. A no-op when the stored value is younger than a
-- minute, which keeps write volume flat however often the app asks.
create or replace function public.chat_touch_presence() returns jsonb
language plpgsql security definer set search_path='' as $$
declare mine public.profiles;begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 update public.profiles set last_seen_at=now()
  where id=auth.uid() and (last_seen_at is null or last_seen_at < now()-interval '1 minute');
 select last_seen_at,last_seen_visible into mine from public.profiles where id=auth.uid();
 return jsonb_build_object('last_seen_at',mine.last_seen_at,'visible',mine.last_seen_visible);
end $$;

-- The other person's presence, only for someone I actually have a live chat
-- with. Their own setting decides whether I see a time at all.
create or replace function public.chat_peer_presence(p_thread uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c public.chat_conversations;peer uuid;p public.profiles;begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 select * into c from public.chat_conversations where id=p_thread and auth.uid() in(client_id,professional_id);
 if not found then raise exception 'chat_not_allowed' using errcode='42501';end if;
 peer:=case when c.client_id=auth.uid() then c.professional_id else c.client_id end;
 select * into p from public.profiles where id=peer;
 if not found then return jsonb_build_object('visible',false,'last_seen_at',null);end if;
 return jsonb_build_object('visible',coalesce(p.last_seen_visible,true),'last_seen_at',case when coalesce(p.last_seen_visible,true) then p.last_seen_at else null end);
end $$;

-- My own switch. Hidden means nobody sees a time for me, and I see nobody's.
create or replace function public.chat_set_last_seen_visible(p_visible boolean) returns jsonb
language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 update public.profiles set last_seen_visible=coalesce(p_visible,true) where id=auth.uid();
 return jsonb_build_object('visible',coalesce(p_visible,true));
end $$;

create table if not exists public.chat_message_stars(
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  starred_at timestamptz not null default now(),
  primary key(user_id,message_id)
);
alter table public.chat_message_stars enable row level security;
revoke all on public.chat_message_stars from public,anon,authenticated;
grant all on public.chat_message_stars to service_role;

-- Star or unstar one message I can actually see.
create or replace function public.chat_star_message(p_message uuid,p_star boolean default true) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m public.chat_messages;begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 select * into m from public.chat_messages where id=p_message;
 if not found then raise exception 'message_not_found' using errcode='42501';end if;
 if not exists(select 1 from public.chat_conversations c where c.id=m.conversation_id and auth.uid() in(c.client_id,c.professional_id)) then
  raise exception 'chat_not_allowed' using errcode='42501';
 end if;
 if coalesce(p_star,true) then
  insert into public.chat_message_stars(user_id,message_id,conversation_id) values(auth.uid(),m.id,m.conversation_id)
  on conflict(user_id,message_id) do nothing;
 else
  delete from public.chat_message_stars where user_id=auth.uid() and message_id=m.id;
 end if;
 return jsonb_build_object('starred',coalesce(p_star,true));
end $$;

-- My starred messages, newest star first, with what the row needs to render.
create or replace function public.chat_starred_messages(p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare rows jsonb;begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 select coalesce(jsonb_agg(x order by x.starred_at desc),'[]'::jsonb) into rows from (
  select s.message_id,s.conversation_id,s.starred_at,m.body,m.created_at,m.author_id,m.photo_id,m.voice_id
   from public.chat_message_stars s join public.chat_messages m on m.id=s.message_id
   where s.user_id=auth.uid() order by s.starred_at desc limit greatest(1,least(coalesce(p_limit,50),200))
 ) x;
 return rows;
end $$;

revoke all on function public.chat_touch_presence(),public.chat_peer_presence(uuid),public.chat_set_last_seen_visible(boolean),public.chat_star_message(uuid,boolean),public.chat_starred_messages(integer) from public,anon,authenticated;
grant execute on function public.chat_touch_presence(),public.chat_peer_presence(uuid),public.chat_set_last_seen_visible(boolean),public.chat_star_message(uuid,boolean),public.chat_starred_messages(integer) to authenticated;
commit;
