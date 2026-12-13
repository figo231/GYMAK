import{it,expect,vi}from'vitest';import{runChatPush,chatPushPayload}from'../supabase/functions/_shared/chatPushRunner.ts';
it('doctor and every other chat use generic content-free notification',()=>{for(const lang of['en','ar']){const p=chatPushPayload('delivery',lang);expect(Object.keys(p).sort()).toEqual(['body','notificationId','priority','title','ttlSeconds']);expect(p.title).toBe('GYMAK');expect(p.body).not.toMatch(/doctor|medical|دكتور|طبي/);}});
it('claims once and distinguishes acceptance from receipt',async()=>{const rpc=vi.fn().mockResolvedValueOnce({data:{delivery_id:'d',token:'t',language:'en'}}).mockResolvedValueOnce({}).mockResolvedValueOnce({data:null});const send=vi.fn().mockResolvedValue({ok:true,messageId:'provider'});const r=await runChatPush({rpc},send);expect(r.accepted_by_fcm).toBe(1);expect(r.receipt).toBe('not_confirmed');expect(send).toHaveBeenCalledTimes(1);expect(send.mock.calls[0][1].body).toBe('You have a new message. Open GYMAK to view it.');});
it('does not retry an unknown send and surfaces persistence failure',async()=>{const rpc=vi.fn().mockResolvedValueOnce({data:{delivery_id:'d',token:'t'}}).mockResolvedValueOnce({error:{}}).mockResolvedValueOnce({data:null});const send=vi.fn().mockRejectedValue(Error('network'));expect((await runChatPush({rpc},send)).outcome_unknown).toBe(1);expect(send).toHaveBeenCalledTimes(1);expect(rpc.mock.calls[1][1].p_state).toBe('outcome_unknown');});

it('gives one conversation one slot in the Android shade',()=>{
  const id='11111111-1111-4111-8111-111111111111';
  const p=chatPushPayload('delivery','ar',undefined,id);
  expect(p.notificationTag).toBe('chat:'+id);
  expect(p.chatConversationId).toBe(id);
  expect(chatPushPayload('delivery','ar').notificationTag).toBeUndefined();
});
it('passes the tag through to the sender',async()=>{
  const id='22222222-2222-4222-8222-222222222222';
  const rpc=vi.fn().mockResolvedValueOnce({data:{delivery_id:'d',token:'t',language:'ar',conversation_id:id}}).mockResolvedValueOnce({}).mockResolvedValueOnce({data:null});
  const send=vi.fn().mockResolvedValue({ok:true,messageId:'m'});
  await runChatPush({rpc},send);
  expect(send.mock.calls[0][1].notificationTag).toBe('chat:'+id);
});
