-- Voice notes in the private chat, on the same rails as photos (0042, 0047).
-- The bytes never stay on the server: the recipient's device downloads once,
-- confirms, and the object is deleted. Seven days is the outer limit.
begin;

create table public.chat_voice_notes(
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  nonce uuid not null,
  path text not null unique,
  bytes integer not null check(bytes between 1 and 204800),
  duration_ms integer not null check(duration_ms between 1000 and 60000),
  status text not null default 'reserved' check(status in('reserved','ready','saved','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '7 days',
  saved_at timestamptz,
  message_id uuid unique references public.chat_messages(id) on delete cascade,
  unique(sender_id,nonce)
);

alter table public.chat_messages add column voice_id uuid references public.chat_voice_notes(id) on delete set null;

alter table public.chat_voice_notes enable row level security;
revoke all on public.chat_voice_notes from public,anon,authenticated;
grant all on public.chat_voice_notes to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('chat-voice','chat-voice',false,204800,array['audio/mp4'])
on conflict(id) do nothing;

-- Same rule as photos: no client Storage policies. Bytes move only through the
-- participant-authorized delivery endpoint.
create function public.chat_voice_reserve(p_thread uuid,p_nonce uuid,p_bytes integer,p_ms integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.chat_conversations;r public.chat_voice_notes;v_id uuid:=gen_random_uuid();begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501';end if;
 if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode='42501';end if;
 select * into c from public.chat_conversations where id=p_thread and auth.uid() in(client_id,professional_id);
 if not found or not public.chat_link_active_v2(c.client_id,c.professional_id,c.kind) then raise exception 'chat_not_allowed' using errcode='42501';end if;
 if public.chat_blocked_between(c.client_id,c.professional_id) then raise exception 'chat_blocked' using errcode='42501';end if;
 if p_nonce is null or p_bytes is null or p_bytes not between 1 and 204800 then raise exception 'invalid_voice';end if;
 if p_ms is null or p_ms not between 1000 and 60000 then raise exception 'voice_too_long';end if;
 perform pg_advisory_xact_lock(hashtext('chat-photo-cap'));
 select * into r from public.chat_voice_notes where sender_id=auth.uid() and nonce=p_nonce;
 if found then
  if r.conversation_id<>p_thread or r.bytes<>p_bytes or r.duration_ms<>p_ms then raise exception 'idempotency_conflict';end if;
  return to_jsonb(r);
 end if;
 if (select count(*) from public.chat_voice_notes where sender_id=auth.uid() and created_at>now()-interval '1 day')>=10 then raise exception 'voice_daily_limit';end if;
 insert into public.chat_voice_notes(id,conversation_id,sender_id,recipient_id,nonce,path,bytes,duration_ms)
 values(v_id,p_thread,auth.uid(),case when c.client_id=auth.uid() then c.professional_id else c.client_id end,p_nonce,p_thread::text||'/'||v_id::text||'.m4a',p_bytes,p_ms)
 returning * into r;
 return to_jsonb(r);
end $$;

create function public.chat_voice_publish(p_voice uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.chat_voice_notes;m public.chat_messages;begin
 select * into r from public.chat_voice_notes where id=p_voice and sender_id=auth.uid() for update;
 if not found then raise exception 'voice_not_allowed' using errcode='42501';end if;
 if r.message_id is not null then select * into m from public.chat_messages where id=r.message_id;return to_jsonb(m);end if;
 if r.expires_at<=now() or r.status<>'reserved' or not exists(select 1 from storage.objects where bucket_id='chat-voice' and name=r.path) then raise exception 'voice_unavailable';end if;
 select * into m from public.chat_send_v2(r.conversation_id,'🎤 فويس نوت',r.nonce);
 update public.chat_messages set voice_id=r.id where id=m.id returning * into m;
 update public.chat_voice_notes set status='ready',message_id=m.id where id=r.id;
 return to_jsonb(m);
end $$;

create function public.chat_voice_access(p_voice uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r public.chat_voice_notes;begin
 if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode='42501';end if;
 select * into r from public.chat_voice_notes where id=p_voice and auth.uid() in(sender_id,recipient_id);
 if not found then raise exception 'voice_not_allowed' using errcode='42501';end if;
 return jsonb_build_object('id',r.id,'conversation_id',r.conversation_id,'sender_id',r.sender_id,'recipient_id',r.recipient_id,'path',r.path,'status',r.status,'expires_at',r.expires_at,'bytes',r.bytes,'duration_ms',r.duration_ms,'blocked',public.chat_blocked_between(r.sender_id,r.recipient_id));
end $$;

-- The service confirms physical object deletion, then records the terminal state.
create function public.chat_voice_removed(p_voice uuid,p_saved boolean) returns void
language plpgsql security definer set search_path='' as $$begin
 update public.chat_voice_notes set status=case when p_saved then 'saved' else 'expired' end,saved_at=case when p_saved then now() else null end where id=p_voice;
end $$;

-- The shared free-storage budget has to see this bucket too, and voice
-- reservations have to be counted while they are still only rows.
create or replace function public.chat_image_budget_write() returns trigger
language plpgsql security definer set search_path='' as $$
declare extra bigint;
begin
 if new.bucket_id not in('chat-delivery','chat-report-evidence','chat-avatars','chat-voice') then return new;end if;
 extra:=case when coalesce(new.metadata->>'size','') ~ '^[0-9]{1,18}$' then (new.metadata->>'size')::bigint when new.bucket_id='chat-avatars' then 102400 else 204800 end;
 perform public.chat_storage_budget_check(extra);return new;
end $$;

create function public.chat_voice_budget_reserve() returns trigger
language plpgsql security definer set search_path='' as $$begin
 perform public.chat_storage_budget_check(new.bytes);return new;
end $$;
create trigger chat_voice_free_budget before insert on public.chat_voice_notes for each row execute function public.chat_voice_budget_reserve();

revoke all on function public.chat_voice_reserve(uuid,uuid,integer,integer),public.chat_voice_publish(uuid),public.chat_voice_access(uuid),public.chat_voice_removed(uuid,boolean) from public,anon,authenticated;
grant execute on function public.chat_voice_reserve(uuid,uuid,integer,integer),public.chat_voice_publish(uuid),public.chat_voice_access(uuid) to authenticated;
grant execute on function public.chat_voice_removed(uuid,boolean) to service_role;
commit;
