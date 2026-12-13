-- Search every conversation the caller is part of, not just the open thread.
-- Read-only, security definer, and it never returns a row the caller has hidden.
begin;
create or replace function public.chat_search_mine_v1(p_query text, p_before_seq bigint default null)
returns table(conversation_id uuid, message_id uuid, seq bigint, body text, created_at timestamptz, peer_label text, kind text)
language sql stable security definer set search_path='' as $$
  select m.conversation_id, m.id, m.seq, m.body, m.created_at,
    coalesce(
      (select nullif(cp.display_name,'') from public.chat_profiles cp where cp.user_id = x.peer and cp.visible),
      (select coalesce(nullif(p.name,''), nullif(p.username,'')) from public.profiles p where p.id = x.peer),
      case when c.client_id = auth.uid() then c.professional_label else c.client_label end
    ) as peer_label,
    c.kind
  from public.chat_messages m
  join public.chat_conversations c on c.id = m.conversation_id
  cross join lateral (select case when c.client_id = auth.uid() then c.professional_id else c.client_id end as peer) x
  where auth.uid() is not null
    and public.chat_has_consent_v2()
    and auth.uid() in (c.client_id, c.professional_id)
    and char_length(btrim(coalesce(p_query,''))) between 2 and 80
    and m.body ilike '%' || btrim(p_query) || '%'
    and (p_before_seq is null or m.seq < p_before_seq)
    and not exists (select 1 from public.chat_message_hides h where h.message_id = m.id and h.user_id = auth.uid())
  order by m.seq desc
  limit 50
$$;
revoke all on function public.chat_search_mine_v1(text,bigint) from public,anon;
grant execute on function public.chat_search_mine_v1(text,bigint) to authenticated;
commit;
