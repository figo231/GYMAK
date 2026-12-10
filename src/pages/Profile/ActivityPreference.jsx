import { useEffect,useState } from 'react';
import { activityOptedIn,setActivityOptIn,recordAppActivity } from '../../lib/appActivity';
import { useAuth } from '../../hooks/useAuth';
import { tx } from "../../lib/i18n/tx";
export default function ActivityPreference(){
 const {user}=useAuth();const [on,setOn]=useState(()=>activityOptedIn(user?.id));const [message,setMessage]=useState('');
 useEffect(()=>{setOn(activityOptedIn(user?.id));setMessage('');},[user?.id]);
 async function change(e){const next=e.target.checked;setOn(next);const ok=await setActivityOptIn(next,user?.id);if(next&&user)await recordAppActivity(user.id);setMessage(!ok?tx('وقفنا التسجيل من الجهاز. حذف القياس السابق محتاج اتصال وحساب مسجل؛ هنحاول نحذفه تلقائيًا لما الاتصال يرجع وانت مسجل بنفس الحساب.'):next?tx('القياس الاختياري شغّال للحساب المسجل.'):tx('القياس متوقف.'));}
 return <div style={{padding:12}}><label style={{display:'flex',gap:12,alignItems:'center'}}><input type="checkbox" disabled={!user} checked={on} onChange={change}/><b>{tx("المساهمة في عدد الحسابات النشطة (اختياري)")}</b></label><p className="notif-note">{tx("شغّال افتراضيًا لكل حساب مسجل، وتقدر توقفه من هنا في أي وقت. طول ما هو شغّال وانت مسجل دخول، بنحفظ معرّف حساب داخلي ويوم فتح التطبيق بتوقيت UTC، مرة يوميًا. من غير اسم أو بريد أو تمارين أو وزن أو رسائل. المالك بيشوف أعداد إجمالية فقط. السجل مرتبط بالحساب داخليًا، مش مجهول بالكامل. الاحتفاظ حتى 90 يوم، والإيقاف بيطلب حذف القياس السابق. مش بيحسب الزوار أو الحسابات اللي وقفت، ومش عدد كل المستخدمين.")}</p><a href="/privacy.html" target="_blank" rel="noreferrer">{tx("سياسة الخصوصية")}</a>{message&&<p role="status" className="notif-note">{message}</p>}</div>;
}
