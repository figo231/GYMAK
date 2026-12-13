// Each message/device is claimed once. Unknown outcomes are not retried blindly.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function chatPushPayload(delivery:string,language:string='ar',preview?:string,conversationId?:string){
 const en=language==='en';
 // The conversation id is a routing key only: no text, no sender, no name. It is also
 // the Android notification tag, so one conversation keeps one slot in the shade.
 // It is optional so a claim without one still sends a plain notification.
 return {title:'GYMAK',body:preview|| (en?'You have a new message. Open GYMAK to view it.':'عندك رسالة جديدة. افتح GYMAK عشان تشوفها.'),notificationId:delivery,priority:'high',ttlSeconds:900,...(conversationId?{chatConversationId:conversationId,notificationTag:`chat:${conversationId}`}:{})};
}
export async function runChatPush(db:any,send:any,limit=50){
 let attempted=0,accepted=0,skipped=0,unknown=0;
 for(let i=0;i<Math.min(Math.max(limit,0),50);i++){
  const {data:p,error}=await db.rpc('chat_push_claim_v1');
  if(error)throw Error('chat_push_claim_failed');if(!p)break;if(p.skipped){skipped++;continue;}
  attempted++;let state='outcome_unknown',provider=null,code=null;
  const conversationId=typeof p.conversation_id==='string'&&UUID.test(p.conversation_id)?p.conversation_id:undefined;
  try{const r=await send(p.token,{...chatPushPayload(p.delivery_id,p.language,p.preview,conversationId),category:'chat'});
   if(r.ok){state='accepted';provider=r.messageId;}else{state=r.errorCode==='UNREGISTERED'?'invalid_token':'failed';code=r.errorCode;}
  }catch{/* Provider may have accepted before the network dropped. */}
  const {error:e}=await db.rpc('chat_push_finish_v1',{p_delivery:p.delivery_id,p_state:state,p_provider:provider,p_error:code});
  if(e||state==='outcome_unknown')unknown++;else if(state==='accepted')accepted++;
 }
 return {attempted,accepted_by_fcm:accepted,skipped,outcome_unknown:unknown,receipt:'not_confirmed'};
}
