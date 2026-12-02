import {beforeEach,it,expect} from 'vitest';
import Store from '../src/lib/store/gymakStore';
import {localMutableRows,localMutableRow,syncMutableDomains} from '../src/lib/sync/mutableDomains';
import {readMutableJournal,rowFingerprint} from '../src/lib/sync/mutableRows';
const owner='00000000-0000-4000-8000-000000000001';
beforeEach(()=>{localStorage.clear();Store.invalidateCache();Store.resetAllData();localStorage.setItem('gymak_local_data_owner_v1',owner);});
const keyOf=(t,r)=>['weight_logs','food_log'].includes(t)?r.date:r.id;
it('localMutableRow returns exactly what finding the key in localMutableRows returns (incl. duplicates and invalid rows)',()=>{
  const s=Store.getRawStateForSync();
  s.weightLogs=[{date:'2026-11-01',weight:80},{date:'2026-11-01',weight:81},{date:'2026-11-02',weight:'bad'},{date:'2026-11-03',weight:82,bodyFat:15}];
  s.exercises.push({id:'c1',name:'Mine',muscle:'chest',sets:3,reps:10,custom:true},{id:'c2',name:'Bad',muscle:'chest',sets:3,reps:9999,custom:true});
  localStorage.setItem('gymak_state_v1',JSON.stringify(s));Store.invalidateCache();
  const all=localMutableRows(owner).rows;
  for(const [t,keys] of Object.entries({weight_logs:['2026-11-01','2026-11-02','2026-11-03','2026-12-01'],exercises:['c1','c2','nope'],food_log:['2026-11-01'],profiles:[owner]})){
    for(const k of keys){
      const expected=all[t].find(r=>keyOf(t,r)===k)||null;
      expect(rowFingerprint(localMutableRow(owner,t,k))).toBe(rowFingerprint(expected));
    }
  }
});
it('a full pull of many remote rows ends with the same local rows and a complete journal',async()=>{
  const profile=localMutableRows(owner).rows.profiles[0];
  const weights=Array.from({length:120},(_,i)=>({id:'x'+i,user_id:owner,date:new Date(Date.UTC(2025,0,1)+i*86400000).toISOString().slice(0,10),weight:70+i%9,body_fat:null,updated_at:'v0'}));
  const db={rpc:async(n)=>n==='guest_import_snapshot'?{data:{profile,weights:structuredClone(weights),food:[],exercises:[],generation:0}}:{data:{ok:true,remote:null}}};
  const r=await syncMutableDomains(owner,db);
  expect(r.conflicts).toBe(0);
  expect(Store.getRawStateForSync().weightLogs.length).toBe(120);
  const j=readMutableJournal(owner);
  expect(Object.keys(j.rows).filter(k=>k.startsWith('weight_logs:')).length).toBe(120);
});
