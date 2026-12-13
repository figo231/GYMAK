// Device-local session state. Exercise logs and this state are saved together by Store.
export const SESSION_SCHEMA = 1;
// Timed work (cardio) is stored as seconds in the same field as reps, so the
// ceiling has to allow a real session instead of cutting 20 minutes to 100.
export const MAX_TIMED_SECONDS = 7200;
export function maxRepsFor(unit) { return unit === 'sec' ? MAX_TIMED_SECONDS : 500; }
export function isTimed(unit) { return unit === 'sec'; }
/** 1230 -> "20:30". Used everywhere a duration is shown or read back. */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? h + ':' : ''}${mm}:${String(sec).padStart(2, '0')}`;
}
export function secondsToMinutes(seconds) { return Math.round(((Number(seconds) || 0) / 60) * 10) / 10; }
export function minutesToSeconds(minutes) { const n = Number(minutes); return Number.isFinite(n) && n > 0 ? Math.round(n * 60) : 0; }
export function createWorkoutSession({id, owner, title, exercises, now = Date.now()}) {
  if (!id || !owner || !Array.isArray(exercises) || !exercises.length) throw Error('invalid_workout_session');
  const seen = new Set();
  const rows = exercises.filter(e => e?.id && !seen.has(e.id) && seen.add(e.id)).map(e => ({
    id:e.id, name:String(e.name || e.id), sets:Math.min(20,Math.max(1,Math.floor(Number(e.sets)||3))),
    reps:Math.min(maxRepsFor(e.unit),Math.max(1,Math.floor(Number(e.reps)||10))), unit:e.unit||'reps', completed:[]
  }));
  if (!rows.length || rows.length > 40) throw Error('invalid_workout_session');
  return {schema:SESSION_SCHEMA,id,owner,title:String(title||'').slice(0,120),startedAt:now,updatedAt:now,status:'active',cursor:0,exercises:rows,restUntil:null};
}
// Next exercise that still has sets left: the first one after the current, else the first one before it.
// In plain top-to-bottom use this is the same as cursor+1.
export function nextIncompleteIndex(exercises,from){
  for(let i=from+1;i<exercises.length;i++)if(exercises[i].completed.length<exercises[i].sets)return i;
  for(let i=0;i<from;i++)if(exercises[i].completed.length<exercises[i].sets)return i;
  return -1;
}
// Lets the person do the listed exercises in any order. Only moves the pointer; nothing is logged or removed.
export function selectWorkoutExercise(session,index,now=Date.now()) {
  if (!session || session.status!=='active') throw Error('workout_not_active');
  if (!Number.isInteger(index) || index<0 || index>=session.exercises.length) throw Error('invalid_workout_exercise');
  if (index===session.cursor) return session;
  return {...session,cursor:index,updatedAt:now};
}
// Swap the exercise at index for another one from the library (machine busy, no rack).
// Only before a set is logged on that exercise, and never a duplicate of one already in the session.
// The replacement brings its own sets, reps and unit; the slot and the pointer stay put.
export function swapWorkoutExercise(session, index, replacement, now = Date.now()) {
  if (!session || session.status !== 'active') throw Error('workout_not_active');
  if (!Number.isInteger(index) || index < 0 || index >= session.exercises.length) throw Error('invalid_workout_exercise');
  if (!replacement || !replacement.id) throw Error('invalid_workout_exercise');
  const row = session.exercises[index];
  if (row.completed.length) throw Error('workout_exercise_has_sets');
  if (row.id === replacement.id) return session;
  if (session.exercises.some((e, i) => i !== index && e.id === replacement.id)) throw Error('workout_exercise_duplicate');
  const next = JSON.parse(JSON.stringify(session));
  next.exercises[index] = {
    id: replacement.id,
    name: String(replacement.name || replacement.id),
    sets: Math.min(20, Math.max(1, Math.floor(Number(replacement.sets) || row.sets))),
    reps: Math.min(maxRepsFor(replacement.unit || row.unit), Math.max(1, Math.floor(Number(replacement.reps) || row.reps))),
    unit: replacement.unit || row.unit || 'reps',
    completed: [],
  };
  next.updatedAt = now;
  return next;
}
// Heavier sets need longer rest: 3 min at 6 reps or fewer, 2 min up to 10, 90 s above (Schoenfeld 2016: 3 min beat 1 min for strength and hypertrophy).
export function restSecondsForReps(reps){const r=Number(reps)||0;return r<=6?180:r<=10?120:90;}
export function nextWorkoutSet(session,{exerciseId,requestId,weight,reps,rir=null,now=Date.now(),restSeconds}) {
  if (!session || session.status!=='active' || !requestId) throw Error('workout_not_active');
  const existing=session.exercises.flatMap(e=>e.completed).find(s=>s.requestId===requestId);
  if(existing) {
    if(existing.exerciseId!==exerciseId || existing.weight!==weight || existing.reps!==reps || existing.rir!==rir) throw Error('workout_request_changed');
    return {session,duplicate:true};
  }
  const row=session.exercises[session.cursor];
  if(!row||row.id!==exerciseId||row.completed.length>=row.sets)throw Error('workout_exercise_changed');
  // Timed work is logged in seconds; reps for everything else.
  if(!Number.isFinite(weight)||weight<0||weight>1500||!Number.isInteger(reps)||reps<1||reps>maxRepsFor(row.unit) || (rir!==null&&(!Number.isInteger(rir)||rir<0||rir>5)))throw Error('invalid_workout_set');
  const next=JSON.parse(JSON.stringify(session));
  next.exercises[next.cursor].completed.push({requestId,exerciseId,weight,reps,rir,at:now});
  if(next.exercises[next.cursor].completed.length>=row.sets){const n=nextIncompleteIndex(next.exercises,next.cursor);if(n!==-1)next.cursor=n;}
  const rest=restSeconds===undefined?(isTimed(row.unit)?60:restSecondsForReps(row.reps)):restSeconds;
  next.updatedAt=now;next.restUntil=now+Math.min(600,Math.max(0,Number(rest)||0))*1000;
  return {session:next,duplicate:false};
}
export function workoutSummary(s,now=Date.now()) {
  const sets=s.exercises.flatMap(e=>e.completed);
  return {sets:sets.length,exercises:s.exercises.filter(e=>e.completed.length).length,plannedSets:s.exercises.reduce((n,e)=>n+e.sets,0),minutes:Math.max(0,Math.round(((s.finishedAt||now)-s.startedAt)/60000)),allDone:s.exercises.every(e=>e.completed.length>=e.sets)};
}
export function finishWorkoutSession(session,now=Date.now()) {
  if(!session||session.status!=='active')throw Error('workout_not_active');
  if(!workoutSummary(session).sets)throw Error('workout_empty');
  return {...session,status:'completed',finishedAt:now,updatedAt:now,restUntil:null};
}

// "اليوم اللي بعده" is offered only for a workout that was finished today and
// only when every planned set was logged: a partial session never counts as a
// finished day, and nothing moves on its own.
export function nextDayEligible(session, { today, rotation, now = Date.now() } = {}) {
  if (!session || session.status !== 'completed') return false;
  if (!rotation || rotation.doneToday) return false;
  if (!Array.isArray(session.exercises) || !session.exercises.length) return false;
  if (!workoutSummary(session, now).allDone) return false;
  if (!today) return true;
  const d = new Date(session.startedAt);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` === today;
}
