// A staged OTA bundle used to wait for the next cold start, and a reopen from
// recents is only a resume, so a released bundle could sit unapplied for days.
// Reload into it on this open instead, once a reload would lose nothing.
export function reloadBlocked({isTraining,doc=typeof document==='undefined'?null:document}){
 if(isTraining())return true;
 if(!doc)return false;
 if(doc.visibilityState!=='visible')return true;
 const el=doc.activeElement;
 return !!el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.isContentEditable===true);
}
export async function applyStagedOtaInSession({activate,blocked,subscribe}){
 const attempt=async()=>{try{return !!(await activate(()=>!blocked()));}catch{return false;}};
 if(await attempt())return true;
 let done=false,off=null;
 off=subscribe(async()=>{
  if(done)return;
  if(await attempt()){done=true;try{off&&off();}catch{}}
 });
 return false;
}
