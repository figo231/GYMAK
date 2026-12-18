import {progressionSuggestion,stalledNote} from "../../lib/workoutIntelligence";
import {findAlternatives} from "../../lib/alternatives";
import {useState,useEffect,useRef} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import Store from '../../lib/store/gymakStore';
import {workoutSummary,nextDayEligible,isTimed,formatDuration,secondsToMinutes,minutesToSeconds} from '../../lib/workoutSession';
import {localISO} from '../../lib/dateKey';
import {useStoreVersion} from '../../hooks/useStoreVersion';
import {isEn} from '../../lib/i18n/lang';
import {dayTitleEn,programDisplay} from '../../lib/i18n/programsEn';
import {DetailTopBar} from '../../components/layout/DetailShell';
import ExerciseAnim from '../../components/ExerciseAnim';
import ScienceLink from '../../components/ScienceLink';
import {fmtClock,remaining} from '../../lib/rest/restTimer';
import './workoutPlayer.css';
import {useWakeLock} from '../../hooks/useWakeLock';
const text=(ar,en)=>isEn()?en:ar;
// Arabic counts: 1 and 2 have their own words, 3-10 take the plural, 11+ the singular again.
function count(n,one,two,few,many){const v=Number(n)||0;if(isEn())return String(v);if(v===1)return one;if(v===2)return two;if(v>=3&&v<=10)return v+' '+few;return v+' '+many;}
export default function WorkoutPlayer(){
 useStoreVersion();const writing=useRef(false);const navigate=useNavigate();const session=Store.getWorkoutSession();
 const [selected,setSelected]=useState([]),[error,setError]=useState(''),[weight,setWeight]=useState(''),[reps,setReps]=useState('10'),[rir,setRir]=useState(''),[saving,setSaving]=useState(false),[confirmFinish,setConfirmFinish]=useState(false),[swapOpen,setSwapOpen]=useState(false),[now,setNow]=useState(Date.now());
 const active=Store.getActiveProgram(),days=active?Store.getProgramDays(active.id):[];
 useWakeLock(!!session);
 const current=session?.exercises[session.cursor],summary=session?workoutSummary(session,now):null;
 const rotation=Store.getProgramRotation();
 const nextDay=nextDayEligible(session,{today:localISO(),rotation,now});
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(t);},[]);
 useEffect(()=>{if(!current)return;const previous=Store.getLastExerciseLog(current.id);setWeight(String(previous?Store.toDisplayWeight(previous.weight):0));
  // Timed work is entered in minutes; the session keeps seconds.
  setReps(String(isTimed(current.unit)?secondsToMinutes(previous?.reps||current.reps):(previous?.reps||current.reps)));setRir('');},[current?.id,session?.id]);
 function start(title,exercises){try{Store.startWorkoutSession(title,exercises);setError('');}catch{setError(text('مقدرناش نبدأ. تأكد إنك داخل بحسابك وفي مساحة على الجهاز.','Could not start. Check your account and device storage.'));}}
 function log(){if(writing.current)return;writing.current=true;setSaving(true);try{
  const timed=isTimed(current.unit);
  const r=timed?minutesToSeconds(reps):Number(reps);
  if(!String(reps).trim()||!(r>0))throw Error('empty');
  if(!timed&&!weight.trim())throw Error('empty');
  const w=timed?0:Number(weight);
  Store.logWorkoutSet(session.id,current.id,crypto.randomUUID(),Store.fromDisplayWeight(w),r,rir===''?null:Number(rir));setError('');}
  catch{setError(text('المجموعة ماتحفظتش. راجع الوزن والعدات والمساحة وجرب تاني.','Set was not saved. Check weight, reps and device storage.'));}
  finally{setSaving(false);setTimeout(()=>{writing.current=false;},350);}}
 function startDeload(){try{Store.startDeloadWeek();setError('');}catch{setError(text('مقدرناش نبدأ الأسبوع الخفيف. جرّب تاني.','Could not start the lighter week. Try again.'));}}
 function endDeload(){try{Store.endDeloadWeek();setError('');}catch{setError(text('مقدرناش نرجّع برنامجك. جرّب تاني.','Could not restore your normal plan. Try again.'));}}
 function finish(){try{Store.finishWorkoutSession(session.id);setConfirmFinish(false);}catch{setError(text('التمرين ماتقفلش. جرّب تاني.','Could not finish. Try again.'));}}
 const all=Store.getExercises();
 const guidance=current?progressionSuggestion(Store.getExerciseLogs(current.id),{targetReps:current.reps,unit:current.unit}):null;
 const stalled=current?stalledNote(Store.getExerciseLogs(current.id),{unit:current.unit}):null;
 const deload=Store.getDeload();
 const deloadDay=days.find(d=>d.deload);
 const deloadCut=deloadDay?deloadDay.deload:null;
 const deloadUntil=deload?String(deload.end).split("-").reverse().join("/"):"";
 const currentFull=current?all.find(e=>e.id===current.id):null;
 const canSwap=!!current&&current.completed.length===0;
 const swapCandidates=currentFull?findAlternatives(currentFull,all,{limit:12}).filter(a=>!session.exercises.some(e=>e.id===a.id)).slice(0,6):[];
 function swapTo(id){
  try{Store.swapWorkoutExercise(session.id,session.cursor,id);setSwapOpen(false);setError('');}
  catch{setError(text('التبديل ماتحفظش. جرّب تاني.','The swap was not saved. Try again.'));}
 }
 return <div className="workout-player">
  <DetailTopBar title={text('وضع التمرين','Workout player')} backTo="/exercises" />
  {error&&<p role="alert" className="wp-error">{error}</p>}
  {deload&&<section className="wp-deload" role="status">
    <b>{text('أسبوع خفيف شغال','Lighter week is on')}</b>
    <p>{deloadCut?text(`نفس التمارين، ومجموعات أقل ${deloadCut.percentLess}% (${deloadCut.before} بقيت ${deloadCut.after})، لحد ${deloadUntil}. بعد كده ترجع لبرنامجك زي ما كان.`,`Same exercises, ${deloadCut.percentLess}% fewer sets (${deloadCut.before} down to ${deloadCut.after}), until ${deloadUntil}. Then your normal plan comes back.`):text(`نفس التمارين، ومجموعات أقل حوالي 40%، لحد ${deloadUntil}. بعد كده ترجع لبرنامجك زي ما كان.`,`Same exercises, about 40% fewer sets, until ${deloadUntil}. Then your normal plan comes back.`)}</p>
    <button type="button" onClick={endDeload}>{text('رجّع برنامجي العادي','Back to my normal plan')}</button>
  </section>}
  {!session||session.status!=='active'?<>
   {session?.status==='completed'&&<section className="wp-summary wp-summary--report"><p>{text('تمرينك اتحفظ','Workout saved')}</p><h2>{count(summary.sets,'مجموعة واحدة','مجموعتين','مجموعات','مجموعة')}</h2><span>{count(summary.exercises,'تمرين واحد','تمرينين','تمارين','تمرين')} · {isEn()?count(summary.minutes,'1 minute','2 minutes','minutes','minutes'):summary.minutes<1?'أقل من دقيقة':count(summary.minutes,'دقيقة واحدة','دقيقتين','دقايق','دقيقة')}</span><p>{text('كل مجموعة موجودة في سجلك. شغل كويس.','Every set is in your history. Good work.')}</p><Link to="/history">{text('شوف سجل التمرين','View history')}</Link>
    {nextDay?<button type="button" className="wp-primary" onClick={()=>{try{Store.finishProgramDay();navigate('/exercises');}catch{setError(text('مقدرناش ننقل لليوم اللي بعده. جرّب تاني.','Could not move to the next day. Try again.'));}}}>{text('اليوم اللي بعده','Next day')} ←</button>:rotation?.doneToday?<p className="wp-muted">{text('يومك في البرنامج اتحسب خلاص النهارده.','Today’s program day is already marked done.')}</p>:!summary.allDone?<p className="wp-muted">{text('تمرين جزئي: اليوم مش بيتحسب خلص. كمّل المجموعات لو عايز اليوم يتحسب.','Partial session: the day is not counted as done. Finish the sets if you want it counted.')}</p>:<p className="wp-muted">{text('التمرين ده مش بتاع النهارده، فمش بننقلك ليوم تاني لوحدنا.','This session was not today, so nothing moves on its own.')}</p>}
   </section>}
   <p className="wp-eyebrow">{text('خطوة بخطوة، من غير تشتيت','ONE SET AT A TIME')}</p><h2>{text('يلا نبدأ تمرينك','Start your workout')}</h2><p className="wp-muted">{text('هنمشي تمرين تمرين. كل مجموعة بتتحفظ فورًا، ولو قفلت تقدر تكمل من مكانك.','Follow your exercises. Each set saves right away, and you can resume after closing.')}</p>
   {days.length>0&&<section><h3>{programDisplay(active).name}</h3><div className="wp-day-list">{days.map((d,i)=><button type="button" key={i} onClick={()=>start(d.title,d.exercises)} disabled={!d.exercises.length}><span className="wp-day-number">{i+1}</span><span><b>{dayTitleEn(d.title)}</b><small>{d.exercises.length} {text('تمارين','exercises')}</small></span><span>←</span></button>)}</div></section>}
   <details className="wp-custom"><summary>{text('كوّن تمرينك من المكتبة','Build your own workout')}</summary><div className="wp-selection">{all.map(e=><label key={e.id}><input type="checkbox" checked={selected.includes(e.id)} disabled={!selected.includes(e.id)&&selected.length>=12} onChange={()=>setSelected(a=>a.includes(e.id)?a.filter(x=>x!==e.id):[...a,e.id])}/>{e.name}</label>)}</div><button type="button" className="wp-primary" disabled={!selected.length} onClick={()=>start(text('تمريني','My workout'),all.filter(e=>selected.includes(e.id)))}>{text('ابدأ التمرين','Start workout')} ({selected.length})</button></details>
  </>:<>
   <div className="wp-session-head"><span className="wp-live">{text('تمرين شغال','IN PROGRESS')}</span><span>{summary.sets} / {summary.plannedSets} {text('مجموعة','sets')}</span></div>
   <h2>{dayTitleEn(session.title)}</h2><div className="wp-progress" role="progressbar" aria-label={text('تقدم التمرين','Workout progress')} aria-valuenow={summary.sets} aria-valuemin={0} aria-valuemax={summary.plannedSets}><i style={{width:(100*summary.sets/summary.plannedSets)+'%'}}/></div>
   <ol className="wp-all" aria-label={text('كل تمارين اليوم','All exercises today')}>{session.exercises.map((e,i)=>{const done=e.completed.length>=e.sets;return <li key={e.id}><button type="button" className={(i===session.cursor&&!summary.allDone?'cur ':'')+(done?'done':'')} aria-current={i===session.cursor&&!summary.allDone?'step':undefined} onClick={()=>{try{Store.selectWorkoutExercise(session.id,i);setError('');}catch{setError(text('مقدرناش نفتح التمرين ده. جرّب تاني.','Could not open that exercise. Try again.'));}}}><b>{i+1}</b><span>{e.name}</span><em>{done?'✓':e.completed.length+'/'+e.sets}</em></button></li>;})}</ol>
   {summary.allDone?<section className="wp-summary wp-summary--done"><h2>{text('خلصت كل المجموعات','All sets complete')}</h2><p>{text('اقفل التمرين عشان تشوف ملخصك.','Finish your workout to see your summary.')}</p><button type="button" className="wp-primary" onClick={finish}>{text('إنهاء وحفظ الملخص','Finish and save summary')}</button></section>:<>
    <div className="wp-exercise-title"><span>{session.cursor+1} / {session.exercises.length}</span><h3>{current.name}</h3><Link to={'/exercise/'+encodeURIComponent(current.id)}>{text('الشرح','How to')}</Link></div>
    {canSwap?<button type="button" className="wp-swap-open" aria-expanded={swapOpen} onClick={()=>setSwapOpen(v=>!v)}>{text('الجهاز مشغول؟ بدّل التمرين','Machine busy? Swap this exercise')}</button>:<p className="wp-muted wp-swap-note">{text('سجلت مجموعات في التمرين ده، فمش هينفع نبدله دلوقتي.','You already logged sets here, so it cannot be swapped now.')}</p>}
    {swapOpen&&canSwap&&<div className="wp-swap" role="group" aria-label={text('بدائل لنفس العضلة','Same-muscle alternatives')}>
      <p className="wp-muted">{text('بدائل لنفس العضلة، بكل واحد عدد مجموعاته وعدّاته. مش هيتسجل حاجة غير لما تسجل مجموعتك.','Same-muscle alternatives, each with its own sets and reps. Nothing is logged until you log your own set.')}</p>
      {swapCandidates.length===0?<p className="wp-muted">{text('مفيش بديل متاح لنفس العضلة دلوقتي.','No alternative for this muscle right now.')}</p>:swapCandidates.map(a=><button key={a.id} type="button" onClick={()=>swapTo(a.id)}><b>{a.name}</b><small>{[a.equipment,a.difficulty,a.sets&&a.reps?`${a.sets}×${a.reps}`:null].filter(Boolean).join(' · ')}</small></button>)}
      <button type="button" className="wp-swap-close" onClick={()=>setSwapOpen(false)}>{text('إلغاء','Cancel')}</button>
    </div>}
    <div className="wp-demo"><div className="wp-media-fallback"><b>{current.name}</b><span>{text("الصورة مش متاحة هنا. شرح الأداء محفوظ في صفحة التمرين.","Image unavailable here. Open the exercise for saved form instructions.")}</span></div><ExerciseAnim exerciseId={current.id} still alt={current.name}/></div>
    <div className="wp-set-dots">{Array.from({length:current.sets},(_,i)=><span key={i} className={i<current.completed.length?'done':i===current.completed.length?'current':''}>{i<current.completed.length?'✓':i+1}</span>)}</div>
    {remaining(session.restUntil,Math.max(now,Date.now()))>0&&<div className="wp-rest" role="status"><span>{text('راحة. خُد وقتك','REST. TAKE YOUR TIME')}</span><b>{fmtClock(remaining(session.restUntil,Math.max(now,Date.now())))}</b><small>{text('المؤقت مش بيمنعك تسجل لما تكون جاهز','Log your next set when you are ready')}</small></div>}
    {guidance&&<p className="wp-muted">{guidance.kind==='consider'?(isEn()?`You may try ${Store.toDisplayWeight(guidance.weight)} ${Store.unitLabel()} if your form is comfortable. A suggestion, not an automatic increase.`:`ممكن تجرب ${Store.toDisplayWeight(guidance.weight)} ${Store.unitLabel()} لو الأداء مريح. اقتراح بس، مش زيادة تلقائية.`):guidance.kind==='learn'?text('سجل يومين مختلفين عشان نشوف اتجاه أدائك.','Log two separate days to see your trend.'):guidance.kind==='maintain'?text('ثبّت الوزن وركّز على الأداء والعدات. أي ألم؟ وقف التمرين.','Keep the load and focus on form and reps. Stop if you feel pain.'):text('زود الوقت براحتك ومع أداء سليم، مش الوزن.','Focus on comfortable duration and good form, not load.')}</p>}
    {stalled&&<p className="wp-muted wp-stalled">{isEn()?`Same weight and reps for the last ${stalled.sessions} sessions. That is common. Check sleep, food and recovery first. A lighter week is one option, not a rule. The evidence for deloading is expert opinion, not trials (Bell et al. 2023).`:`نفس الوزن ونفس التكرارات في آخر ${stalled.sessions} جلسات. ده شائع. راجع نومك وأكلك وراحتك الأول. والأسبوع الخفيف اختيار، مش قاعدة. الدليل عليه رأي خبراء مش تجارب (Bell وآخرون 2023).`}</p>}
    {stalled&&<ScienceLink cardId="bell-2023-deload" />}
    {stalled&&!deload&&<div className="wp-deload-offer">
      <button type="button" className="wp-primary" onClick={startDeload}>{text('ابدأ أسبوع خفيف','Start a lighter week')}</button>
      <small>{text('نفس التمارين، ومجموعات أقل حوالي 40% لمدة أسبوع، وبعدها ترجع زي ما كنت. تقدر ترجّعه في أي وقت.','Same exercises, about 40% fewer sets for a week, then you go back to where you were. You can undo it any time.')}</small>
    </div>}
    {isTimed(current.unit)&&<p className="wp-muted">{text('المدة المستهدفة','Target time')} <b dir="ltr">{formatDuration(current.reps)}</b> · {text('اكتب الدقايق، وتقدر تكتب نص دقيقة (0.5).','Enter minutes; halves like 0.5 are fine.')}</p>}
    <div className="wp-fields">{!isTimed(current.unit)&&<label>{text('الوزن','Weight')} ({Store.unitLabel()})<input inputMode="decimal" type="number" min="0" step="0.5" value={weight} onChange={e=>setWeight(e.target.value)}/></label>}<label>{isTimed(current.unit)?text('الدقايق','Minutes'):text('العدات','Reps')}<input inputMode="decimal" type="number" min={isTimed(current.unit)?'0.5':'1'} step={isTimed(current.unit)?'0.5':'1'} value={reps} onChange={e=>setReps(e.target.value)}/></label></div>
    <label className="wp-rir">{text('كان فاضلك كام عدة؟ (اختياري)','Reps left in reserve? (optional)')}<select value={rir} onChange={e=>setRir(e.target.value)}><option value="">{text('مش متأكد','Not sure')}</option>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n}{n===5?'+':''}</option>)}</select></label>
    <button type="button" className="wp-primary" disabled={saving} onClick={log}>{text('✓ سجل المجموعة','✓ Log set')} {current.completed.length+1}</button>
   </>}
   <p className="wp-muted wp-saved">{text('محفوظ على الجهاز. ارجع وكمل في أي وقت.','Saved on this device. Come back and continue anytime.')}</p>
   {summary.sets===0&&<button type="button" className="wp-finish" onClick={()=>{try{Store.cancelEmptyWorkoutSession(session.id);setError('');}catch{setError(text('مقدرناش نلغي التمرين. جرّب تاني.','Could not cancel workout. Try again.'));}}}>{text('إلغاء تمرين لسه مبدأش','Cancel unstarted workout')}</button>}
   {summary.sets>0&&!summary.allDone&&<button type="button" className="wp-finish" onClick={()=>setConfirmFinish(true)}>{text('إنهاء التمرين بدري','Finish workout early')}</button>}
   {confirmFinish&&<div className="wp-confirm" role="alertdialog" aria-label={text('إنهاء التمرين؟','Finish workout?')}><h3>{text('ننهي التمرين؟','Finish workout?')}</h3><p>{text('المجموعات اللي سجلتها محفوظة. الباقي مش هيتسجل كأنه خلص.','Your logged sets are saved. Unfinished sets will not count as complete.')}</p><button type="button" className="wp-primary" onClick={finish}>{text('احفظ الملخص','Save summary')}</button><button type="button" className="wp-finish" onClick={()=>setConfirmFinish(false)}>{text('نكمل تمرين','Keep going')}</button></div>}
  </>}
 </div>;
}
