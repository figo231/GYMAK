-- Delete for both sides: the author removes their own message and the row
-- leaves the server for every client, including an installed APK that reads
-- chat_messages directly. reply_to is already ON DELETE SET NULL, so a quote
-- of a deleted message keeps the rest of its row. No flag, no soft delete.
begin;
create or replace function public.chat_delete_for_all_v1(p_conversation uuid, p_message uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_author uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if not public.chat_has_consent_v2() then raise exception 'consent_required' using errcode='42501'; end if;
  select m.author_id into v_author
    from public.chat_messages m
    join public.chat_conversations c on c.id = m.conversation_id
   where m.id = p_message and m.conversation_id = p_conversation
     and auth.uid() in (c.client_id, c.professional_id);
  if v_author is null then raise exception 'invalid_delete_target'; end if;
  if v_author <> auth.uid() then raise exception 'not_author'; end if;
  delete from public.chat_messages
   where id = p_message and conversation_id = p_conversation and author_id = auth.uid();
  return jsonb_build_object('deleted', true, 'message_id', p_message);
end $$;
revoke all on function public.chat_delete_for_all_v1(uuid,uuid) from public,anon;
grant execute on function public.chat_delete_for_all_v1(uuid,uuid) to authenticated;
commit;
