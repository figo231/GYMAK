import {useEffect,useMemo,useRef,useState} from 'react';
import {fetchVoice,VOICE_MAX_MS} from '../lib/chatVoice';
import {isEn} from '../lib/i18n/lang';
import {tx} from '../lib/i18n/tx';

function clock(ms){const total=Math.max(0,Math.round(ms/1000));const m=Math.floor(total/60),s=total%60;return `${m}:${String(s).padStart(2,'0')}`;}
// A stable shape per note, so the waveform never dances between renders.
function bars(id,count=34){let h=2166136261;for(let i=0;i<String(id).length;i++){h^=String(id).charCodeAt(i);h=Math.imul(h,16777619);}const out=[];for(let i=0;i<count;i++){h=Math.imul(h^h>>>15,2246822507);const v=((h>>>0)%100)/100;out.push(28+Math.round(v*72));}return out;}

/** One voice note in the thread: waveform, play/pause, drag to seek. */
export default function ChatVoice({voiceId,userId,mine}){
 const en=isEn();
 const [url,setUrl]=useState(null),[error,setError]=useState(""),[playing,setPlaying]=useState(false),[progress,setProgress]=useState(0),[duration,setDuration]=useState(0);
 const audio=useRef(null);
 const shape=useMemo(()=>bars(voiceId), [voiceId]);
 useEffect(()=>{
  let alive=true,objectUrl=null;
  (async()=>{
   try{
    const blob=await fetchVoice(userId,voiceId,mine);
    if(!alive)return;
    objectUrl=URL.createObjectURL(blob);
    setUrl(objectUrl);
   }catch(e){
    if(!alive)return;
    const s=String(e?.message||e||'');
    setError(/expired|unavailable|410/.test(s)?(en?'This note expired before it was saved.':'الفويس نوت ده انتهت مدته قبل ما يتحفظ.'):(en?'Could not load this note. Check your connection.':'مقدرناش نحمّل الفويس نوت. اتأكد من النت.'));
   }
  })();
  return()=>{alive=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[userId,voiceId,mine,en]);
 useEffect(()=>()=>{audio.current?.pause();},[]);
 function toggle(){
  const el=audio.current;if(!el)return;
  if(el.paused){el.play().then(()=>setPlaying(true)).catch(()=>setError(en?'This note could not be played on this phone.':'الفويس نوت ده مش بيتشغل على الموبايل.'));}
  else{el.pause();setPlaying(false);}
 }
 function seekTo(clientX,node){
  const el=audio.current;if(!el||!node||!el.duration)return;
  const box=node.getBoundingClientRect();
  const ratio=Math.min(1,Math.max(0,(clientX-box.left)/box.width));
  el.currentTime=el.duration*ratio;
  setProgress(ratio*100);
 }
 function onWaveDown(e){e.currentTarget.setPointerCapture?.(e.pointerId);seekTo(e.clientX,e.currentTarget);}
 function onWaveMove(e){if(e.buttons)seekTo(e.clientX,e.currentTarget);}
 if(error)return <p className="pc-voice-error" role="status">{error}</p>;
 const total=clock((duration||0)*1000);
 const now=clock(((duration||0)*1000)*(progress/100));
 return <div className={`pc-voice ${mine?"mine":"theirs"}`}>
  <button type="button" className="pc-voice-play" disabled={!url} aria-label={playing?(en?'Pause':'إيقاف'):(en?'Play':'تشغيل')} onClick={toggle}>{playing?"❚❚":"▶"}</button>
  <div className="pc-voice-body">
   <div className="pc-voice-wave" role="slider" aria-label={en?'Seek':'تنقل في التسجيل'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} tabIndex={0}
        onPointerDown={onWaveDown} onPointerMove={onWaveMove}
        onKeyDown={e=>{const el=audio.current;if(!el||!el.duration)return;if(e.key==='ArrowLeft'){el.currentTime=Math.max(0,el.currentTime-2);}if(e.key==='ArrowRight'){el.currentTime=Math.min(el.duration,el.currentTime+2);}}}>
    {shape.map((h,i)=>{const on=(i/shape.length)*100<progress;return <span key={i} className={on?"on":""} style={{height:h+"%"}}/>;})}
   </div>
   <span className="pc-voice-time" dir="ltr">{playing||progress>0?`${now} / ${total}`:total}</span>
  </div>
  {url&&<audio ref={audio} src={url} preload="metadata" onLoadedMetadata={e=>setDuration(e.currentTarget.duration||0)} onTimeUpdate={e=>{const d=e.currentTarget.duration||0;setProgress(d?Math.min(100,(e.currentTarget.currentTime/d)*100):0);}} onEnded={()=>{setPlaying(false);setProgress(0);}}/>}
 </div>;
}

/** The recording strip: hold, slide left to cancel, or lock for hands-free. */
export function VoiceRecorderBar({startedAt,locked=false,cancelArmed=false,onStop,onCancel,onLock,en}){
 const [ms,setMs]=useState(0);
 useEffect(()=>{
  const timer=setInterval(()=>setMs(Date.now()-startedAt),200);
  return()=>clearInterval(timer);
 },[startedAt]);
 const left=Math.max(0,VOICE_MAX_MS-ms);
 return <div className={"pc-voice-record"+(cancelArmed?" cancel":"")+(locked?" locked":"")} role="status" aria-live="polite">
  <span className="pc-voice-dot" aria-hidden="true"/>
  <span className="pc-voice-record-time" dir="ltr">{clock(ms)}</span>
  {locked
   ? <span className="pc-voice-record-left">{en?'Recording hands-free':'بيسجل من غير ما تمسك'}</span>
   : <span className="pc-voice-record-left">{cancelArmed?(en?'Release to cancel':'سيب عشان تلغي'):`${en?'Slide left to cancel':'اسحب لليسار للإلغاء'} · ${Math.ceil(left/1000)}${en?'s':' ث'}`}</span>}
  {!locked&&<button type="button" className="pc-voice-lock" aria-label={en?'Lock recording':'ثبّت التسجيل'} onClick={onLock}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></button>}
  {locked&&<button type="button" className="pc-voice-record-cancel" aria-label={en?'Delete recording':'امسح التسجيل'} onClick={onCancel}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg></button>}
  {locked&&<button type="button" className="pc-voice-record-stop" aria-label={en?'Send voice note':'إرسال الفويس نوت'} onClick={onStop}><svg viewBox="0 0 24 24"><path d="m21 3-7.5 18-3.8-7.7L2 9.5 21 3Z"/><path d="m21 3-11.3 10.3"/></svg></button>}
 </div>;
}
export {clock as voiceClock};
