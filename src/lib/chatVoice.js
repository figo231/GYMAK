import {supabase} from './supabaseClient';
import {registerPlugin,Capacitor} from '@capacitor/core';
const VoiceNote=registerPlugin('VoiceNote');
const DB='gymak_chat_voice_v1';
// A minute at 24 kbps mono lands near 180 KB, so a note costs about the same
// room as the 200 KB photo the chat already sends.
export const VOICE_MAX_MS=60000;
export const VOICE_MAX_BYTES=204800;
export const VOICE_MIN_MS=1000;
export function voiceLocalKey(user,id){if(!user||!id)throw Error('invalid_voice_key');return `${user}:${id}`;}
export function createVoiceStore(idb=globalThis.indexedDB){
 if(!idb)throw Error('local_storage_required');
 const open=()=>new Promise((res,rej)=>{const r=idb.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('voice',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
 async function run(mode,fn){const db=await open();try{return await new Promise((res,rej)=>{const tx=db.transaction('voice',mode),r=fn(tx.objectStore('voice'));tx.oncomplete=()=>res(r.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}finally{db.close();}}
 return {get:(u,p)=>run('readonly',s=>s.get(voiceLocalKey(u,p))),put:(u,p,blob)=>run('readwrite',s=>s.put({id:voiceLocalKey(u,p),blob,savedAt:Date.now()})),del:(u,p)=>run('readwrite',s=>s.delete(voiceLocalKey(u,p)))};
}
let local;const store=()=>local||(local=createVoiceStore());
export const localVoice=(u,p)=>store().get(u,p);
export const deleteLocalVoice=(u,p)=>store().del(u,p);
export const voiceSupported=()=>Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable('VoiceNote');
export function base64ToBlob(base64,mime='audio/mp4'){
 const binary=atob(base64);const bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Blob([bytes],{type:mime});
}
export async function startVoiceNote(){
 if(!voiceSupported())throw Error('voice_unsupported');
 await VoiceNote.start();
}
export async function cancelVoiceNote(){if(!voiceSupported())return;try{await VoiceNote.cancel();}catch{}}
// The recorder stops itself at 62 s as a hard stop, so a backgrounded app can
// never keep the microphone open. A note that comes back too long or too big
// is refused here rather than uploaded.
export async function finishVoiceNote(){
 if(!voiceSupported())throw Error('voice_unsupported');
 const result=await VoiceNote.stop();
 const ms=Number(result?.msDuration||0);
 if(!(ms>=VOICE_MIN_MS))throw Error('voice_too_short');
 const blob=base64ToBlob(result.audioBase64,result.mimeType||'audio/mp4');
 if(!blob.size||blob.size>VOICE_MAX_BYTES)throw Error(ms>VOICE_MAX_MS?'voice_too_long':'voice_too_large');
 if(ms>VOICE_MAX_MS+2000)throw Error('voice_too_long');
 return {blob,ms:Math.min(ms,VOICE_MAX_MS)};
}
async function call(action,voice,body,extra={}){
 if(!supabase)throw Error('not_configured');
 const {data,error}=await supabase.functions.invoke('chat-voice',{body:body||{},headers:{'x-voice-action':action,...(voice?{'x-voice-id':voice}:{}),...extra}});
 if(error){let detail;try{detail=await error.context?.clone?.().json();}catch{}if(detail?.error)throw Error(detail.error);throw error;}
 return data;
}
export async function sendVoice(user,thread,nonce,blob,ms){
 if(blob.type!=='audio/mp4'||!blob.size||blob.size>VOICE_MAX_BYTES)throw Error('invalid_voice');
 await store().put(user,`pending-${nonce}`,blob);
 const result=await call('upload',null,blob,{'Content-Type':'audio/mp4','x-chat-thread':thread,'x-voice-nonce':nonce,'x-voice-ms':String(ms)});
 await store().put(user,result.voiceId,blob);
 await store().del(user,`pending-${nonce}`);
 return result.message;
}
export const voiceStatus=id=>call('status',id);
export async function fetchVoice(user,id,sender=false){
 const cached=await store().get(user,id);
 if(cached?.blob)return cached.blob;
 const blob=await call('download',id);
 if(!(blob instanceof Blob)||!blob.size||blob.size>VOICE_MAX_BYTES)throw Error('invalid_voice');
 await store().put(user,id,blob);
 const check=await store().get(user,id);
 if(!check?.blob||check.blob.size!==blob.size)throw Error('local_save_failed');
 if(!sender)await call('saved',id);
 return blob;
}
export const confirmVoiceSaved=id=>call('saved',id);
export function voiceSendError(error,en=false){
 const s=String(error?.message||error||'');
 if(/voice_daily_limit/.test(s))return en?'You can send up to 10 voice notes in 24 hours. Try again later.':'وصلت لحد 10 فويس نوت خلال 24 ساعة. استنى لحد ما يعدّي وقت من اللي بعتهم.';
 if(/photo_storage_full|photo_capacity/.test(s))return en?'Free chat storage is full. Sending is paused until space is freed. No payment will be made.':'مساحة الشات المجانية وصلت للحد الآمن. الإرسال متوقف لحد ما مساحة تفضى. مش هيتم دفع أي مبلغ.';
 if(/voice_too_long/.test(s))return en?'A voice note is one minute at most. Record a shorter one.':'أقصى مدة للفويس نوت دقيقة واحدة. سجل حاجة أقصر.';
 if(/voice_too_short/.test(s))return en?'That was too short. Hold the microphone and speak.':'التسجيل قصير أوي. اضغط على المايك واتكلم.';
 if(/voice_too_large|invalid_voice/.test(s))return en?'This recording could not be sent. Record a shorter note.':'التسجيل ده مش عارفين نبعته. سجل مدة أقصر.';
 if(/mic_denied|record_failed/.test(s))return en?'The microphone is off for this app. Allow it in phone settings, then try again.':'المايك مقفول للتطبيق. اسمح بيه من إعدادات الموبايل وجرب تاني.';
 if(/voice_unsupported/.test(s))return en?'Voice notes work in the app, not the browser. Open GYMAK on your phone.':'الفويس نوت شغال في التطبيق مش في المتصفح. افتح جيمك على الموبايل.';
 return en?'Voice note not confirmed. Keep this recording and retry. Device storage and internet are required.':'إرسال الفويس نوت لسه مش مؤكد. احتفظ بالتسجيل وجرب تاني. لازم نت ومساحة على جهازك.';
}
