import {useEffect,useRef,useState} from 'react';
import {fetchVoice,VOICE_MAX_MS} from '../lib/chatVoice';
import {isEn} from '../lib/i18n/lang';
import {tx} from '../lib/i18n/tx';

function clock(ms){const total=Math.max(0,Math.round(ms/1000));const m=Math.floor(total/60),s=total%60;return `${m}:${String(s).padStart(2,'0')}`;}

/** One voice note in the thread: play, pause, and a progress line. */
export default function ChatVoice({voiceId,userId,mine}){
 const en=isEn();
 const [url,setUrl]=useState(null),[error,setError]=useState(""),[playing,setPlaying]=useState(false),[progress,setProgress]=useState(0),[duration,setDuration]=useState(0);
 const audio=useRef(null);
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
 if(error)return <p className="pc-voice-error" role="status">{error}</p>;
 return <div className={`pc-voice ${mine?"mine":"theirs"}`}>
  <button type="button" className="pc-voice-play" disabled={!url} aria-label={playing?(en?'Pause':'إيقاف'):(en?'Play':'تشغيل')} onClick={toggle}>{playing?"❚❚":"▶"}</button>
  <div className="pc-voice-track" aria-hidden="true"><span style={{width:progress+"%"}}/></div>
  <span className="pc-voice-time" dir="ltr">{clock(duration*(progress/100)||0)}</span>
  {url&&<audio ref={audio} src={url} preload="metadata" onLoadedMetadata={e=>setDuration(e.currentTarget.duration||0)} onTimeUpdate={e=>{const d=e.currentTarget.duration||0;setProgress(d?Math.min(100,(e.currentTarget.currentTime/d)*100):0);}} onEnded={()=>{setPlaying(false);setProgress(0);}}/>}
 </div>;
}

/** The recording strip that replaces the input while the microphone is on. */
export function VoiceRecorderBar({startedAt,onStop,onCancel,en}){
 const [ms,setMs]=useState(0);
 useEffect(()=>{
  const timer=setInterval(()=>setMs(Date.now()-startedAt),200);
  return()=>clearInterval(timer);
 },[startedAt]);
 const left=Math.max(0,VOICE_MAX_MS-ms);
 return <div className="pc-voice-record" role="status" aria-live="polite">
  <span className="pc-voice-dot" aria-hidden="true"/>
  <span className="pc-voice-record-time" dir="ltr">{clock(ms)}</span>
  <span className="pc-voice-record-left">{txfLeft(left,en)}</span>
  <button type="button" className="pc-voice-record-cancel" onClick={onCancel}>{en?'Cancel':'إلغاء'}</button>
  <button type="button" className="btn btn-primary pc-voice-record-stop" onClick={onStop}>{en?'Stop and review':'وقف وراجع'}</button>
 </div>;
}
function txfLeft(left,en){const s=Math.ceil(left/1000);return en?`${s}s left`:`فاضل ${s} ثانية`;}
export {clock as voiceClock};
