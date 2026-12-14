import {useState} from 'react';
import {useAuth} from '../../hooks/useAuth';
import {mutableConflicts,chooseMutableConflict} from '../../lib/sync/mutableConflictReview';
import {syncManager} from '../../lib/sync/syncManager';
import {isEn} from '../../lib/i18n/lang';

// What a saved row is, in the user's words. Internal ids (profiles:<uuid>, …)
// never reach the screen.
const ROW_TITLES={
 profiles:['بيانات حسابك','Your account details'],
 weight_logs:['سجل الوزن','A weight entry'],
 food_log:['سجل الأكل','A food entry'],
 exercises:['تمرين من مكتبتك','An exercise from your library'],
};
const FIELD_LABELS={
 name:['الاسم','Name'],username:['اسم المستخدم','Username'],bio:['نبذة','About'],avatar:['الصورة','Photo'],cover:['الغلاف','Cover'],
 cover_gradient:['لون الغلاف','Cover colour'],gender:['الجنس','Gender'],height_cm:['الطول (سم)','Height (cm)'],level:['المستوى','Level'],
 xp:['النقاط','XP'],xp_next:['نقاط المستوى الجاي','XP for the next level'],member_since:['تاريخ الانضمام','Member since'],
 goal_weight:['الوزن المستهدف','Goal weight'],active_program_id:['البرنامج الحالي','Active program'],best_streak:['أفضل سلسلة','Best streak'],
 unit:['وحدة الوزن','Weight unit'],lang:['اللغة','Language'],notif_enabled:['إشعارات التذكير','Reminder notifications'],notif_time:['وقت التذكير','Reminder time'],
 date:['التاريخ','Date'],weight:['الوزن (كجم)','Weight (kg)'],body_fat:['نسبة الدهون','Body fat'],
 items:['الأكل المسجل','Logged food'],total_kcal:['السعرات','Calories'],total_protein:['بروتين','Protein'],total_carbs:['كارب','Carbs'],total_fat:['دهون','Fat'],
 muscle:['العضلة','Muscle'],secondary:['عضلات مساعدة','Secondary muscles'],sets:['المجموعات','Sets'],reps:['التكرارات','Reps'],
};
const HIDDEN_FIELDS=['id'];

function rowKind(rowId){
 const [table,rest]=String(rowId||'').split(':');
 return {table:table||'',rest:rest||''};
}
function rowTitle(row,en){
 const {table}=rowKind(row.id);
 const pair=ROW_TITLES[table];
 const base=pair?pair[en?1:0]:(en?'Saved data':'بيانات محفوظة');
 const name=row.local?.name||row.remote?.name;
 if(table==='exercises'&&name)return base+': '+name;
 const date=row.local?.date||row.remote?.date;
 if(date)return base+' · '+date;
 return base;
}
function fmtValue(v,en){
 if(v===null||v===undefined||v==='')return en?'empty':'فاضي';
 if(typeof v==='boolean')return v?(en?'on':'مفعّل'):(en?'off':'مقفول');
 if(Array.isArray(v))return en?`${v.length} items`:`${v.length} عناصر`;
 if(typeof v==='object')return en?'saved values':'قيم محفوظة';
 return String(v);
}
function differences(local,remote){
 const a=local||{},b=remote||{};
 const keys=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!HIDDEN_FIELDS.includes(k));
 return keys.filter(k=>JSON.stringify(a[k]??null)!==JSON.stringify(b[k]??null));
}

export default function SyncConflictReview(){
 const {user}=useAuth();const [revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!user?.id)return null;const owner=user.id,en=isEn();let rows;
 try{rows=mutableConflicts(owner);}catch{return <p role="alert">{en?'Sync recovery data could not be read. Do not clear app data.':'معرفناش نفتح بيانات استرجاع المزامنة. متحذفش بيانات التطبيق.'}</p>;}
 async function choose(row,value){setBusy(true);setError('');try{chooseMutableConflict(owner,row.id,row.fingerprint,value);await syncManager.manualSync();setRevision(revision+1);}catch{setError(en?'Not confirmed. Both copies are kept. Retry after connecting.':'الاختيار لسه متأكدش. النسختين محفوظين. اتصل وجرب تاني.');}finally{setBusy(false);}}
 if(!rows.length)return null;
 return <section className="glass" style={{padding:16,marginBottom:16}}>
  <h2>{en?'Review sync differences':'راجع اختلافات المزامنة'}</h2>
  <p>{en?'Neither copy was overwritten. Pick the one to keep for each difference. Original local revisions stay on this device. Another change on the server will require a new review.':'مستبدلناش أي نسخة. اختار اللي تحتفظ بيه لكل اختلاف. النسخ المحلية الأصلية بتفضل على الجهاز. لو السيرفر اتغير تاني هنطلب مراجعة جديدة.'}</p>
  {error&&<p role="alert">{error}</p>}
  {rows.map(row=>{
   const changed=differences(row.local,row.remote);
   return <article key={row.id} style={{borderTop:'1px solid var(--border)',paddingBlock:16}}>
    <h3 style={{margin:'0 0 10px',fontSize:15}}>{rowTitle(row,en)}</h3>
    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
     <thead><tr>
      <th style={{textAlign:'start',padding:'4px 0',fontWeight:700,color:'var(--text-dim)'}}>{en?'Field':'البيان'}</th>
      <th style={{textAlign:'start',padding:'4px 0',fontWeight:700,color:'var(--text-dim)'}}>{en?'This device':'على الجهاز'}</th>
      <th style={{textAlign:'start',padding:'4px 0',fontWeight:700,color:'var(--text-dim)'}}>{en?'Server':'على السيرفر'}</th>
     </tr></thead>
     <tbody>{changed.map(k=>{
      const pair=FIELD_LABELS[k];
      return <tr key={k}>
       <td style={{padding:'4px 0',fontWeight:700}}>{pair?(en?pair[1]:pair[0]):k}</td>
       <td style={{padding:'4px 0'}} dir="auto">{fmtValue(row.local?.[k],en)}</td>
       <td style={{padding:'4px 0'}} dir="auto">{fmtValue(row.remote?.[k],en)}</td>
      </tr>;
     })}</tbody>
    </table>
    <div style={{display:'flex',gap:8,marginTop:12,flexWrap:'wrap'}}>
     <button className="btn" disabled={busy} onClick={()=>choose(row,'local')}>{en?'Keep this device copy':'احتفظ بنسخة الجهاز'}</button>
     <button className="btn" disabled={busy} onClick={()=>choose(row,'remote')}>{en?'Keep server copy':'احتفظ بنسخة السيرفر'}</button>
    </div>
   </article>;
  })}
 </section>;
}
