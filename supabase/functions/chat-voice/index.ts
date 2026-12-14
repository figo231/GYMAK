import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.45.0';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type, x-chat-thread, x-voice-nonce, x-voice-id, x-voice-action, x-voice-ms, x-chat-photo-cleanup-secret'};
const answer=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
const MAX=204800;
// Voice notes ride the same rails as photos: the sender uploads once, the
// recipient downloads once, and the object leaves the server the moment that
// device confirms it saved. Nothing is stored long term.
export function createVoiceHandler(createClient:any,env:{get:(key:string)=>string|undefined}){return async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return answer({error:'method_not_allowed'},405);
 const jwt=(req.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
 const url=env.get('SUPABASE_URL')!,anon=env.get('SUPABASE_ANON_KEY')!,key=env.get('SUPABASE_SERVICE_ROLE_KEY')!;
 const service=createClient(url,key,{auth:{persistSession:false}});
 const action=req.headers.get('x-voice-action');
 if(action==='cleanup'){
  const expected=env.get('CHAT_PHOTO_CLEANUP_SECRET')||'';
  const supplied=req.headers.get('x-chat-photo-cleanup-secret')||'';
  let diff=expected.length^supplied.length;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^(supplied.charCodeAt(i)||0);
  if(!expected||diff)return answer({error:'not_allowed'},403);
  const {data:rows,error}=await service.from('chat_voice_notes').select('id,path').in('status',['reserved','ready']).lt('expires_at',new Date().toISOString()).limit(200);
  if(error)return answer({error:'cleanup_failed'},500);
  let removed=0,failed=0;
  for(const row of rows||[]){const {error:e}=await service.storage.from('chat-voice').remove([row.path]);if(!e){const {error:r}=await service.rpc('chat_voice_removed',{p_voice:row.id,p_saved:false});if(!r)removed++;else failed++;}else failed++;}
  return answer({removed,failed},failed?500:200);
 }
 const {data:auth,error:authError}=await service.auth.getUser(jwt);
 if(authError||!auth?.user)return answer({error:'not_authenticated'},401);
 const user=createClient(url,anon,{global:{headers:{Authorization:`Bearer ${jwt}`}},auth:{persistSession:false}});
 try{
  if(action==='upload'){
   if(req.headers.get('content-type')!=='audio/mp4')return answer({error:'audio_only'},400);
   const length=Number(req.headers.get('content-length'));if(length>MAX)return answer({error:'voice_too_large'},413);
   const ms=Number(req.headers.get('x-voice-ms'));if(!Number.isInteger(ms)||ms<1000||ms>60000)return answer({error:'voice_too_long'},400);
   // Bound the stream rather than accepting an unbounded arrayBuffer allocation.
   const reader=req.body?.getReader();if(!reader)return answer({error:'invalid_voice'},400);
   const chunks:Uint8Array[]=[];let total=0;
   while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX){await reader.cancel();return answer({error:'voice_too_large'},413);}chunks.push(value);}
   const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
   // An MP4 container always carries 'ftyp' at byte 4. Anything else is not audio we made.
   const brand=String.fromCharCode(bytes[4]||0,bytes[5]||0,bytes[6]||0,bytes[7]||0);
   if(total<16||brand!=='ftyp')return answer({error:'invalid_voice'},400);
   const {data:r,error}=await user.rpc('chat_voice_reserve',{p_thread:req.headers.get('x-chat-thread'),p_nonce:req.headers.get('x-voice-nonce'),p_bytes:total,p_ms:ms});
   if(error)throw error;
   if(!r.message_id){
    const {error:budgetError}=await service.rpc('chat_storage_budget_check',{p_extra:total});if(budgetError)throw budgetError;
    const {error:e}=await service.storage.from('chat-voice').upload(r.path,bytes,{contentType:'audio/mp4',upsert:false,cacheControl:'0'});
    if(e&&!/already exists|Duplicate/i.test(e.message))throw e;
   }
   const {data:m,error:publishError}=await user.rpc('chat_voice_publish',{p_voice:r.id});if(publishError)throw publishError;
   return answer({message:m,voiceId:r.id});
  }
  const {data:r,error}=await user.rpc('chat_voice_access',{p_voice:req.headers.get('x-voice-id')});if(error)throw error;
  if(action==='status')return answer(r);
  if(action==='saved'){
   if(r.recipient_id!==auth.user.id)return answer({error:'recipient_only'},403);
   if(r.status==='saved')return answer({saved:true});
   if(r.status!=='ready')return answer({error:'voice_unavailable'},410);
   const {error:e}=await service.storage.from('chat-voice').remove([r.path]);if(e)throw e;
   const {error:updateError}=await service.rpc('chat_voice_removed',{p_voice:r.id,p_saved:true});if(updateError)throw updateError;
   return answer({saved:true});
  }
  if(action==='download'){
   if(r.status!=='ready'||new Date(r.expires_at).getTime()<=Date.now())return answer({error:'voice_expired_or_saved'},410);
   if(r.blocked)return answer({error:'chat_blocked'},403);
   const {data:blob,error:e}=await service.storage.from('chat-voice').download(r.path);if(e)throw e;
   return new Response(blob,{headers:{...cors,'Content-Type':'audio/mp4','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  return answer({error:'invalid_action'},400);
 }catch(e){return answer({error:String((e as Error)?.message||'voice_failed').slice(0,160)},400);}
};}
if(import.meta.main)Deno.serve(createVoiceHandler(createClient,Deno.env));
