import {it,expect,vi} from 'vitest';
import {applyStagedOtaInSession,reloadBlocked} from '../src/lib/update/otaSessionApply';
function setup(p={}){
 let fire=null;
 const d={activate:vi.fn(async canCommit=>(canCommit()?true:false)),blocked:()=>false,subscribe:cb=>{fire=cb;return()=>{fire=null;}},...p};
 return {...d,run:()=>applyStagedOtaInSession(d),fire:()=>fire&&fire()};
}
it('applies the staged bundle on this open when a reload is safe',async()=>{
 const x=setup();
 expect(await x.run()).toBe(true);
 expect(x.activate).toHaveBeenCalledTimes(1);
 expect(x.fire()).toBe(null);
});
it('waits while a workout is running and applies on the next foreground',async()=>{
 let training=true;
 const x=setup({blocked:()=>training});
 expect(await x.run()).toBe(false);
 expect(x.activate).toHaveBeenCalledTimes(1);
 training=false;
 await x.fire();
 expect(x.activate).toHaveBeenCalledTimes(2);
 expect(x.fire()).toBe(null);
});
it('does not apply while the app is hidden or a field has focus',async()=>{
 const doc={visibilityState:'hidden',activeElement:null};
 expect(reloadBlocked({isTraining:()=>false,doc})).toBe(true);
 doc.visibilityState='visible';doc.activeElement={tagName:'TEXTAREA'};
 expect(reloadBlocked({isTraining:()=>false,doc})).toBe(true);
 doc.activeElement={tagName:'INPUT',isContentEditable:false};
 expect(reloadBlocked({isTraining:()=>false,doc})).toBe(true);
 doc.activeElement={tagName:'DIV',isContentEditable:false};
 expect(reloadBlocked({isTraining:()=>false,doc})).toBe(false);
 expect(reloadBlocked({isTraining:()=>true,doc:{visibilityState:'visible',activeElement:null}})).toBe(true);
});
it('a failing activation never rejects and keeps the retry armed',async()=>{
 const activate=vi.fn(async()=>{throw Error('native');});
 const x=setup({activate});
 expect(await x.run()).toBe(false);
 const pending=x.fire();
 expect(typeof pending.then).toBe('function');
 await pending;
 expect(activate).toHaveBeenCalledTimes(2);
});
it('applies once and stops listening after it commits',async()=>{
 let n=0;
 const activate=vi.fn(async canCommit=>{n++;return n>1&&canCommit();});
 const x=setup({activate});
 expect(await x.run()).toBe(false);
 await x.fire();
 expect(x.fire()).toBe(null);
});
