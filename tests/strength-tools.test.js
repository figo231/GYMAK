import {describe,it,expect} from 'vitest';
import {plateBreakdown,warmupLadder,repMaxTable,estimate1RM,isFreshRecord,PLATES_LB} from '../src/lib/strength';
describe('plates',()=>{
 it('100 kg on a 20 kg bar = 40 per side = 25+15',()=>{const r=plateBreakdown(100,20);expect(r.perSide).toEqual([{plate:25,count:1},{plate:15,count:1}]);expect(r.achieved).toBe(100);expect(r.short).toBe(0);});
 it('the bar only',()=>{const r=plateBreakdown(20,20);expect(r.perSide).toEqual([]);expect(r.achieved).toBe(20);});
 it('below the bar is flagged, never negative plates',()=>{const r=plateBreakdown(10,20);expect(r.tooLight).toBe(true);expect(r.perSide).toEqual([]);});
 it('an unloadable target reports what is short',()=>{const r=plateBreakdown(21,20);expect(r.achieved).toBe(20);expect(r.short).toBe(1);});
 it('fractional plates add up',()=>{const r=plateBreakdown(62.5,20);expect(r.achieved).toBe(62.5);expect(r.perSide.reduce((s,x)=>s+x.plate*x.count,0)*2+20).toBe(62.5);});
 it('lb set: 225 on 45 = 90 per side = 2x45',()=>{const r=plateBreakdown(225,45,PLATES_LB);expect(r.perSide).toEqual([{plate:45,count:2}]);});
 it('bad input returns null',()=>{expect(plateBreakdown('x',20)).toBeNull();expect(plateBreakdown(100,0)).toBeNull();expect(plateBreakdown(100,20,[])).toBeNull();});
 it('exhaustive: never exceeds the target, per-side matches',()=>{for(let t=20;t<=300;t+=2.5){const r=plateBreakdown(t,20);expect(r.achieved).toBeLessThanOrEqual(t+1e-9);expect(r.short).toBeGreaterThanOrEqual(0);expect(r.short).toBeLessThan(2.5+1e-9);}});
});
describe('warm-up ladder',()=>{
 it('ramps up to below the working weight',()=>{const l=warmupLadder(100,2.5);expect(l.map(x=>x.kg)).toEqual([40,60,75,90]);expect(l.every((x,i)=>i===0||x.kg>l[i-1].kg)).toBe(true);expect(l.at(-1).kg).toBeLessThan(100);});
 it('light weights drop duplicate sets',()=>{const l=warmupLadder(10,2.5);expect(l.every((x,i)=>x.kg<10&&(i===0||x.kg>l[i-1].kg))).toBe(true);});
 it('never below the empty bar when one is given',()=>{expect(warmupLadder(60,2.5,20).every(x=>x.kg>=20)).toBe(true);});
 it('nothing for bad input',()=>{expect(warmupLadder(0)).toEqual([]);expect(warmupLadder('a')).toEqual([]);});
});
describe('rep table',()=>{
 it('1 rep equals the 1RM and weights fall as reps rise',()=>{const t=repMaxTable(100,2.5);expect(t).toHaveLength(12);expect(t[0].kg).toBe(100);for(let i=1;i<t.length;i++)expect(t[i].kg).toBeLessThanOrEqual(t[i-1].kg);});
 it('round trip: weight from the table gives about the same 1RM',()=>{for(const r of [3,5,8,10]){const row=repMaxTable(120,0.5).find(x=>x.reps===r);expect(Math.abs(estimate1RM(row.kg,r)-120)).toBeLessThan(2.5);}});
 it('empty for bad input',()=>{expect(repMaxTable(0)).toEqual([]);});
});
describe('fresh record',()=>{
 const now=new Date('2026-12-02T10:00:00');
 it('this week yes, older no, junk no',()=>{expect(isFreshRecord('2026-12-02',now)).toBe(true);expect(isFreshRecord('2026-11-27',now)).toBe(true);expect(isFreshRecord('2026-11-20',now)).toBe(false);expect(isFreshRecord('nope',now)).toBe(false);});
});
import {adjustEnd,getRestSound,setRestSound,QUICK_REST} from '../src/lib/rest/restTimer';
describe('rest timer helpers',()=>{
 it('adjustEnd adds and subtracts but keeps at least 5 s',()=>{expect(adjustEnd(100000,15,0)).toBe(115000);expect(adjustEnd(100000,-15,0)).toBe(85000);expect(adjustEnd(3000,-15,0)).toBe(5000);});
 it('sound setting defaults on and persists',()=>{localStorage.clear();expect(getRestSound()).toBe(true);setRestSound(false);expect(getRestSound()).toBe(false);setRestSound(true);expect(getRestSound()).toBe(true);expect(QUICK_REST).toEqual([60,90,120,180]);});
});
