import {beforeEach,it,expect} from 'vitest';
import Store from '../src/lib/store/gymakStore';
import {LIMITS,validateExercise,validateExerciseLog,validatePR} from '../src/lib/sync/validate';
beforeEach(()=>{localStorage.clear();Store.invalidateCache();Store.resetAllData();});
const today=new Date().toISOString().slice(0,10);
it('every value Store.logSet accepts at the limits passes the sync validator',()=>{
  const id=Store.getExercises()[0].id;
  Store.logSet(id,LIMITS.logWeight,LIMITS.logSets,LIMITS.logReps);
  const l=Store.getRawStateForSync().exerciseLogs[id].slice(-1)[0];
  expect(validateExerciseLog({...l,exerciseId:id})).toBe(true);
  expect(()=>Store.logSet(id,LIMITS.logWeight+1,1,1)).toThrow();
  expect(()=>Store.logSet(id,10,LIMITS.logSets+1,1)).toThrow();
  expect(()=>Store.logSet(id,10,1,LIMITS.logReps+1)).toThrow();
});
it('updateExerciseLog enforces the same bounds',()=>{
  const id=Store.getExercises()[0].id;Store.logSet(id,50,3,10);
  expect(Store.updateExerciseLog(id,0,{weight:LIMITS.logWeight+1,sets:3,reps:10})).toBeNull();
  expect(Store.updateExerciseLog(id,0,{weight:50,sets:LIMITS.logSets+1,reps:10})).toBeNull();
  expect(Store.updateExerciseLog(id,0,{weight:50,sets:3,reps:LIMITS.logReps+1})).toBeNull();
  expect(Store.updateExerciseLog(id,0,{weight:50,sets:2.5,reps:10})).toBeNull();
  expect(Store.updateExerciseLog(id,0,{weight:60,sets:4,reps:12})).not.toBeNull();
  const l=Store.getRawStateForSync().exerciseLogs[id][0];expect(validateExerciseLog({...l,exerciseId:id})).toBe(true);
});
it('timed custom exercise at 600 seconds and the max sets are valid for sync',()=>{
  expect(validateExercise({id:'a',name:'Plank',muscle:'core',sets:LIMITS.exerciseSets,reps:600})).toBe(true);
  expect(validateExercise({id:'a',name:'Plank',muscle:'core',sets:3,reps:601})).toBe(false);
  expect(validatePR({exerciseId:'x',date:today,weight:LIMITS.logWeight,prevWeight:0})).toBeDefined();
});
