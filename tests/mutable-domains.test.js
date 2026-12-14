import {beforeEach,it,expect,vi} from 'vitest';
import Store from '../src/lib/store/gymakStore';import {syncMutableDomains,localMutableRows} from '../src/lib/sync/mutableDomains';import {rowFingerprint,readMutableJournal} from '../src/lib/sync/mutableRows';
const owner='00000000-0000-4000-8000-000000000001';
beforeEach(()=>{localStorage.clear();Store.invalidateCache();Store.resetAllData();localStorage.setItem('gymak_local_data_owner_v1',owner);});
function client(){const profile=localMutableRows(owner).rows.profiles[0];const snapshot={profile,weights:[],food:[],exercises:[],generation:0};const calls=[];return {snapshot,calls,rpc:async(name,p)=>{if(name==='guest_import_snapshot')return {data:structuredClone(snapshot)};calls.push(p);const prop={profiles:'profile',weight_logs:'weights',food_log:'food',exercises:'exercises'}[p.p_table],key=p.p_key;const current=prop==='profile'?snapshot.profile:snapshot[prop].find(r=>(r.date||r.id)===key)||null;if(rowFingerprint(current)!==rowFingerprint(p.p_expected))return {data:{ok:false,remote:current}};const next=p.p_delete?null:{...p.p_data,updated_at:'v'+calls.length};if(prop==='profile')snapshot.profile=next;else{snapshot[prop]=snapshot[prop].filter(r=>(r.date||r.id)!==key);if(next)snapshot[prop].push(next);}return {data:{ok:true,remote:next}};}};}
it('runs the real Store/domain adapter: a stale local row pulls a newer remote row without writing it back',async()=>{Store.addWeight(80);const db=client();await syncMutableDomains(owner,db);expect(db.calls).toHaveLength(1);const date=db.snapshot.weights[0].date;db.snapshot.weights[0]={...db.snapshot.weights[0],weight:78,updated_at:'another-device'};await syncMutableDomains(owner,db);expect(db.calls).toHaveLength(1);expect(Store.getWeightEntries().find(r=>r.date===date).weight).toBe(78);});
it('preserves divergent offline weight on both sides and reports conflict',async()=>{Store.addWeight(80);const db=client();await syncMutableDomains(owner,db);Store.addWeight(82);db.snapshot.weights[0].weight=78;const result=await syncMutableDomains(owner,db);expect(result.conflicts).toBe(1);expect(Store.getLatestWeight().weight).toBe(82);expect(db.snapshot.weights[0].weight).toBe(78);expect(Object.values(readMutableJournal(owner).conflicts)[0].local.weight).toBe(82);});
it('propagates an acknowledged remote deletion instead of resurrecting it',async()=>{Store.addWeight(80);const db=client();await syncMutableDomains(owner,db);db.snapshot.weights=[];await syncMutableDomains(owner,db);expect(Store.getWeightEntries()).toHaveLength(0);expect(db.calls).toHaveLength(1);});
it('applies profile nulls intentionally and never loses local rows on an RPC failure',async()=>{const db=client();await syncMutableDomains(owner,db);Store.setProfileName('Local');const before=localStorage.getItem('gymak_state_v1');const errorClient={rpc:async(name)=>name==='guest_import_snapshot'?{data:db.snapshot}:{error:Error('offline')}};await expect(syncMutableDomains(owner,errorClient)).rejects.toThrow('offline');expect(localStorage.getItem('gymak_state_v1')).toBe(before);});
it('rejects malformed remote data rather than treating it as missing and uploading over it',async()=>{const db=client();db.snapshot.weights=[{date:'2026-02-30',weight:80}];await expect(syncMutableDomains(owner,db)).rejects.toThrow('invalid_mutable_remote');expect(db.calls).toHaveLength(0);});
it('does not clear local-only built-in exercise tombstones during cloud reconciliation',async()=>{const id=Store.getExercises()[0].id;const state=Store.getRawStateForSync();state.exercises=state.exercises.filter(e=>e.id!==id);state.deletedExerciseIds=[id];localStorage.setItem('gymak_state_v1',JSON.stringify(state));Store.invalidateCache();const db=client();await syncMutableDomains(owner,db);expect(Store.getDeletedExerciseIds()).toContain(id);Store.invalidateCache();expect(Store.getExercises().some(e=>e.id===id)).toBe(false);});
it('isolates a malformed local record: it is preserved, remote data does not replace it, and other rows still sync',async()=>{const state=Store.getRawStateForSync();state.weightLogs=[{date:'2026-11-25',weight:'broken'}];state.foodLog=state.foodLog||[];localStorage.setItem('gymak_state_v1',JSON.stringify(state));Store.invalidateCache();const db=client();db.snapshot.weights=[{date:'2026-11-25',weight:80}];const r=await syncMutableDomains(owner,db);expect(r.dropped).toBe(1);expect(Store.getRawStateForSync().weightLogs).toEqual([{date:'2026-11-25',weight:'broken'}]);});
it('a custom exercise with a now-valid 600 second hold syncs, and an invalid custom exercise does not stop other rows',async()=>{const ex=Store.addExercise({name:'Plank hold',muscle:'core',sets:3,reps:600,unit:'sec'});expect(Store.getExercises().find(e=>e.name==='Plank hold').reps).toBe(600);Store.addWeight(80);const state=Store.getRawStateForSync();state.exercises.push({id:'bad-one',name:'Bad',muscle:'chest',sets:3,reps:9999,custom:true});localStorage.setItem('gymak_state_v1',JSON.stringify(state));Store.invalidateCache();const db=client();const r=await syncMutableDomains(owner,db);expect(r.dropped).toBe(1);expect(db.calls.some(c=>JSON.stringify(c).includes('Plank hold'))).toBe(true);expect(db.calls.some(c=>JSON.stringify(c).includes('bad-one'))).toBe(false);expect(db.calls.some(c=>JSON.stringify(c).includes('80'))).toBe(true);});
it('acknowledges unchanged values without rewriting the main Store or scheduling reminders',async()=>{const db=client(),spy=vi.spyOn(Store,'applySyncedMutableRow');await syncMutableDomains(owner,db);expect(spy).not.toHaveBeenCalled();spy.mockRestore();});

// A brand-new account has no baseline yet, so any difference used to be kept as a
// conflict for the user to review. The notification switch differs by design
// (device default on, server default off) and must never surface as a problem.
it('treats a notif_enabled-only profile difference as a normal update, never a conflict', async () => {
  Store.setProfileName('كريم');
  const db = client();
  const local = localMutableRows(owner).rows.profiles[0];
  db.snapshot.profile = { ...local, notif_enabled: !local.notif_enabled };
  const result = await syncMutableDomains(owner, db);
  expect(result.conflicts).toBe(0);
  expect(Object.keys(readMutableJournal(owner).conflicts)).toHaveLength(0);
  expect(db.snapshot.profile.notif_enabled).toBe(local.notif_enabled);
});

it('still reports a real profile conflict when another field changed too', async () => {
  Store.setProfileName('كريم');
  const db = client();
  const local = localMutableRows(owner).rows.profiles[0];
  db.snapshot.profile = { ...local, name: 'اسم تاني', notif_enabled: !local.notif_enabled };
  const result = await syncMutableDomains(owner, db);
  expect(result.conflicts).toBe(1);
});
