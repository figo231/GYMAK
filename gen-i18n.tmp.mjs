import {readFileSync, writeFileSync} from 'node:fs';
const src = readFileSync('src/pages/AiCoach/answerEngine.js','utf8');
const {EN} = await import('./src/lib/i18n/en.js');
const {EN_EXTRA} = await import('./src/lib/i18n/enExtra.js');
const keys = new Set();
for (const m of src.matchAll(/\btx\(\s*"((?:[^"\\\n]|\\.)*)"\s*\)/g)) keys.add(JSON.parse('"'+m[1]+'"'));
for (const m of src.matchAll(/\btxf\(\s*"((?:[^"\\\n]|\\.)*)"/g)) keys.add(JSON.parse('"'+m[1]+'"'));
for (const m of src.matchAll(/\btxf\(\s*`((?:[^`\\]|\\.)*)`/g)) keys.add(m[1].replace(/\\`/g,'`').replace(/\\"/g,'"'));
const missing = [...keys].filter(k=>/[\u0600-\u06FF]/.test(k) && !EN[k] && !EN_EXTRA[k]);
const T = {
"من غير أدوات":"no equipment",
"فهمت إنك عايز خطة.":"Got it, you want a plan.",
"خطة 3 أيام في الأسبوع بالوزن الجسمي، كل جلسة 30-40 دقيقة:":"A 3-day-a-week bodyweight plan, 30-40 minutes per session:",
"التمارين اللي مش في مكتبة التطبيق (زي سكوات وزن الجسم وجسر المؤخرة) تقدر تضيفها كتمرين مخصص من صفحة التمارين وتتابعها.":"Moves that aren't in the app's library (like bodyweight squats and glute bridges) can be added as a custom exercise from the Exercises page and tracked there.",
"تقدر تطبقه من \"برامج التدريب الجاهزة\" في صفحة حسابي.":"You can apply it from \"Ready Training Programs\" on your account page.",
"اختار برنامج من \"برامج التدريب الجاهزة\" في صفحة حسابي حسب عدد أيامك المتاحة.":"Pick a program from \"Ready Training Programs\" on your account page, based on how many days you have.",
"ابدأ بعجز حوالي 300 إلى 500 سعرة تحت احتياجك، مع مشي يومي. المعدل العملي للخسارة لحد حوالي 1% من وزنك في الأسبوع، والأبطأ أسهل في الحفاظ على العضل. ده إرشاد عملي مش رقم مثبت لكل الناس، وما تنزلش تحت 1200 سعرة (ستات) أو 1500 (رجال) من غير دكتور.":"Start with a deficit of about 300 to 500 calories under your needs, with a daily walk. A practical rate of loss is up to about 1% of your bodyweight a week, and slower is easier on muscle. This is practical guidance, not a fixed number for everyone, and don't go below 1200 calories (women) or 1500 (men) without a doctor.",
"زوّد حوالي 250 إلى 400 سعرة فوق احتياجك، والزيادة العملية حوالي 0.25 إلى 0.5% من وزنك في الأسبوع. ده إرشاد عملي مش رقم مثبت لكل الناس.":"Add about 250 to 400 calories above your needs, and a practical gain is about 0.25 to 0.5% of your bodyweight a week. This is practical guidance, not a fixed number for everyone.",
"خلي سعراتك قريبة من احتياجك، والبروتين موزّع على 3-4 وجبات.":"Keep your calories close to your needs, with protein spread across 3-4 meals.",
"الخطة دي اقتراح مبني على قواعد جاهزة وبياناتك، مش برنامج مخصص من مدرب حقيقي ولا تشخيص طبي.":"This plan is a suggestion built from fixed rules and your own data, not a custom program from a real coach, and not a medical diagnosis.",
" ولو هدفك تضخيم، زوّد حوالي 250 إلى 400 سعرة فوق احتياجك مع تدريب مقاومة منتظم (إرشاد عملي).":" And if your goal is bulking, add about 250 to 400 calories above your needs with regular resistance training (practical guidance).",
"لو حاسس بألم فعلي (مش مجرد تعب عضلي عادي)، وقف التمرين اللي بيوجعك فورًا ولا تكمل عليه. في أول أيام الإصابة البسيطة خلّي الراحة نسبية وارجع للحركة الخفيفة بالتدريج على قد ما الألم يسمح (المراجع الحديثة بتتحفظ على الثلج والمسكنات المضادة للالتهاب). ولو الألم استمر أو كان قوي أو معاه ورم أو خدر، لازم تشوف دكتور عظام أو مختص علاج طبيعي بدل ما تكمل تمرين. أنا مش بديل عن استشارة طبية.":"If you feel actual pain (not just ordinary muscle fatigue), stop the exercise that hurts right away and don't push through it. In the first days of a minor injury keep rest relative and go back to light movement gradually, as far as the pain allows (recent reviews are cautious about ice and anti-inflammatory painkillers). If the pain continues, is severe, or comes with swelling or numbness, see an orthopaedic doctor or a physiotherapist instead of training through it. I am not a substitute for medical advice.",
"النوم مهم للاستشفاء — الجهات المتخصصة بتنصح البالغين بـ7 ساعات أو أكتر، وخلي بين كل تمرين لنفس العضلة يوم أو يومين راحة على الأقل عشان تسترجع صح.":"Sleep matters for recovery: specialist bodies advise adults to get 7 hours or more, and leave at least a day or two between sessions for the same muscle so you recover properly.",
"وزنك اتغيّر {0}{1} كجم آخر أسبوع (من {2} لـ {3}). الوزن بيتذبذب من يوم ليوم بسبب المياه والملح والأكل، فبُص على متوسط كذا أسبوع مش على يوم واحد.":"Your weight changed {0}{1} kg in the last week (from {2} to {3}). Weight swings day to day because of water, salt and food, so look at the average over a few weeks, not a single day.",
"{0} سم":"{0} cm",
"هدفك {0}":"Your goal is {0}",
"فهمت من كلامك: {0}.":"From what you said: {0}.",
"• اليوم {0}: {1}":"• Day {0}: {1}",
"أنسب برنامج جاهز في التطبيق لحالتك: {0} ({1}). {2}":"The best ready program in the app for you: {0} ({1}). {2}",
"التغذية: بروتينك اليومي حوالي {0} جم.":"Nutrition: your daily protein is about {0} g.",
" ومعاه ":" plus ",
};
const have = Object.keys(T).filter(k=>missing.includes(k)).length;
console.log('missing', missing.length, 'mapped', have);
const unmatched = missing.filter(k=>!(k in T));
console.log('unmatched:', JSON.stringify(unmatched));
const extraKeys = Object.keys(T).filter(k=>!missing.includes(k));
console.log('mapped but not in missing:', JSON.stringify(extraKeys));
if (unmatched.length || extraKeys.length) process.exit(1);
let out = '\n';
for (const k of missing) out += '  ' + JSON.stringify(k) + ': ' + JSON.stringify(T[k]) + ',\n';
const file = readFileSync('src/lib/i18n/enExtra.js','utf8');
const idx = file.lastIndexOf('};');
writeFileSync('src/lib/i18n/enExtra.js', file.slice(0, idx) + out.trimStart() + file.slice(idx));
console.log('appended', missing.length);
