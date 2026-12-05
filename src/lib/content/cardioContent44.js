// Release 44: cardio section for both genders. Prescription sources: docs/cardio-44-sources.md.
// Exercises are shared (no gender tag). Programs use only: "both" so men and women both see them.
const A = "https://www.acefitness.org/resources/everyone/";
const SAFE = { ar: "ابدأ بسرعة ومجهود تقدر تكمل بيهم. وقف لو حسيت بألم في الصدر أو دوخة شديدة أو ضيق نفس غير طبيعي، واسأل دكتور لو عندك مرض قلب أو ضغط أو بتبدأ بعد انقطاع طويل.", en: "Start at a speed and effort you can sustain. Stop for chest pain, severe dizziness or unusual breathlessness, and check with a doctor first if you have heart disease, high blood pressure, or are returning after a long break." };
const R = (id, p) => ({ id, ...p });
const DATA = [
  R("treadmill-brisk-walk", { label: "كارديو", sec: "أرجل", sets: 1, reps: 1200, eq: "جهاز", diff: "مبتدئ", venue: "gym", src: A + "exercise-library/",
    ar: { name: "مشي سريع على السير", d: "مشي بسرعة تخليك تتنفس أسرع من العادي وتقدر تتكلم. أبسط كارديو تبدأ بيه، والمدة بالثواني مش تكرارات.",
      i: ["سخّن دقيقتين بمشي هادي.", "زوّد السرعة لحد ما تحس بنفس أسرع وتقدر تتكلم جمل قصيرة (اختبار الكلام).", "امشي بخطوات طبيعية وصدر مرفوع ونظرك لقدام، وسيب المقابض.", "كمّل المدة وبعدين قلل السرعة دقيقتين قبل ما تقف."],
      setup: "سير ثابت، وحزام الأمان متوصل لو موجود. ابدأ بسرعة مريحة وزوّد بالتدريج.", feel: "نفس أسرع من العادي وسخونة خفيفة في الرجلين، من غير ألم في الركبة أو الكعب.", mistakes: ["مسك المقابض بقوة والميل لقدام.", "خطوات طويلة جدًا بتتعب الركبة.", "سرعة عالية من الأول."] },
    en: { name: "Brisk Treadmill Walk", d: "Walking at a pace that makes you breathe faster than normal while you can still talk. The simplest cardio to start with. Time is in seconds, not reps.",
      i: ["Warm up for two minutes at an easy walk.", "Raise the speed until your breathing is faster but you can still speak short sentences (the talk test).", "Walk with natural steps, tall chest and eyes forward, hands off the rails.", "Finish the time, then slow down for two minutes before stopping."],
      setup: "Stable treadmill, safety clip attached if available. Start at a comfortable speed and increase gradually.", feel: "Faster breathing and mild warmth in the legs, with no knee or heel pain.", mistakes: ["Gripping the rails and leaning forward.", "Over-long steps that stress the knee.", "Starting too fast."] } }),
  R("treadmill-run", { label: "كارديو", sec: "أرجل", sets: 1, reps: 900, eq: "جهاز", diff: "متوسط", venue: "gym", src: A + "resources/pros/expert-articles/5415/5-essential-tips-for-improving-running-form/",
    ar: { name: "جري على السير", d: "جري بمجهود متوسط على السير. المدة بالثواني. ابدأ بتبديل مشي وجري لو لسه جديد.",
      i: ["سخّن 3 دقايق بمشي سريع.", "ابدأ الجري بسرعة تقدر تتكلم فيها بصعوبة بسيطة، ميل خفيف من الكاحل مش من الوسط.", "ثني الدراع حوالي 90 درجة والكتف مرتاح وخطوة قصيرة وسريعة.", "قلل السرعة ومشي دقيقتين لما تخلص."],
      setup: "جزمة جري مناسبة. لو جديد على الجري بدّل دقيقة جري ودقيقة مشي.", feel: "نفس أسرع ومجهود واضح في الرجلين والسمانة. الألم الحاد في الركبة أو الساق مش حاجة تكمل عليها.", mistakes: ["الخطوة الطويلة مع نزول الكعب بعيد قدام الجسم.", "الميل من الوسط.", "السرعة اللي بتخليك مش قادر تتكلم في كل الجلسة."] },
    en: { name: "Treadmill Run", d: "Running at a moderate effort on the treadmill. Time is in seconds. If you are new, alternate walking and running.",
      i: ["Warm up for 3 minutes with a brisk walk.", "Start running at a pace where talking takes some effort, with a slight lean from the ankles, not the waist.", "Bend your arms about 90 degrees, relax your shoulders, and take short quick steps.", "Slow to a walk for two minutes when finished."],
      setup: "Proper running shoes. If you are new, alternate one minute running with one minute walking.", feel: "Faster breathing and clear effort in the legs and calves. Sharp knee or shin pain is not something to push through.", mistakes: ["Over-striding with the heel landing far in front of the body.", "Leaning from the waist.", "A pace where you cannot speak for the whole session."] } }),
  R("stair-climber", { label: "كارديو", sec: "أرداف، أرجل", sets: 1, reps: 600, eq: "جهاز", diff: "متوسط", venue: "gym", src: A + "blog/4829/try-this-fat-blasting-step-mill-interval-workout/",
    ar: { name: "جهاز السلم (Stair Climber)", d: "طلوع سلم دوّار بيشغّل الرجلين والأرداف ومجهوده عالي بالنسبة لوقته. المدة بالثواني.",
      i: ["اضبط السرعة على مستوى بطيء وسخّن دقيقتين.", "قف مستقيم وحط القدم كلها على الدرجة، ومسك الحواجز بخفة للتوازن بس.", "زوّد السرعة لحد ما تحس بنفس أسرع وتقدر تتكلم جمل قصيرة.", "قلل السرعة دقيقتين قبل ما تنزل."],
      setup: "اضبط السرعة بتدرج. ابدأ بمدة قصيرة (5 إلى 10 دقايق) لأن الجهاز تعبان على الرجلين.", feel: "مجهود في الأرداف والفخذ الأمامي ونفس أسرع.", mistakes: ["الميل لقدام والاتكاء على الحواجز.", "الوقوف على أطراف الأصابع بس.", "سرعة أعلى من قدرتك."] },
    en: { name: "Stair Climber", d: "A rotating staircase machine that works the legs and glutes and is demanding for its time. Time is in seconds.",
      i: ["Set a slow speed and warm up for two minutes.", "Stand tall and place the whole foot on each step, holding the rails lightly for balance only.", "Raise the speed until your breathing is faster but you can still speak short sentences.", "Slow down for two minutes before stepping off."],
      setup: "Increase speed gradually. Start with a short time (5 to 10 minutes) because the legs fatigue quickly.", feel: "Effort in the glutes and front thighs and faster breathing.", mistakes: ["Leaning forward and resting on the rails.", "Standing only on the toes.", "A speed beyond your ability."] } }),
  R("jump-rope", { label: "كارديو", sec: "سمانة، كتف", sets: 5, reps: 60, eq: "حبل", diff: "متوسط", venue: "home", src: A + "blog/6395/7-health-benefits-of-jumping-rope/",
    ar: { name: "نط الحبل", d: "نط حبل بقفزات صغيرة. مجهوده عالي ومكانه صغير. اتعمل مجموعات بالثواني مع راحة بينها.",
      i: ["اختار حبل طوله يوصل لتحت إبطك لما تقف على منتصفه.", "ادّي الحبل بمعصمك مش بكتفك، والكوع قريب من الجسم.", "اقفز قفزة صغيرة كام سنتيمتر بس وانزل على مشط القدم بركب مرنة.", "ارتاح 30 إلى 60 ثانية بين المجموعات."],
      setup: "سطح مش صلب جدًا وجزمة بنعل ثابت. لو جديد ابدأ بـ 20 إلى 30 ثانية.", feel: "نبض سريع وشغل في السمانة والكتف. ألم في الساق أو الكعب علامة تقلل المدة.", mistakes: ["قفزات عالية.", "دوران الحبل من الكتف.", "النزول على الكعب بصلابة."] },
    en: { name: "Jump Rope", d: "Rope jumping with small hops. High effort in a small space. Done as timed rounds with rest between.",
      i: ["Pick a rope that reaches your armpits when you stand on its middle.", "Turn the rope with your wrists, not your shoulders, elbows close to your sides.", "Hop only a few centimetres and land on the balls of your feet with soft knees.", "Rest 30 to 60 seconds between rounds."],
      setup: "A not-too-hard surface and shoes with a stable sole. If you are new, start with 20 to 30 second rounds.", feel: "A fast pulse and work in the calves and shoulders. Shin or heel pain is a sign to cut the time.", mistakes: ["High jumps.", "Turning the rope from the shoulders.", "Landing stiffly on the heels."] } }),
  R("burpees", { label: "كارديو", sec: "جسم كامل", sets: 4, reps: 8, eq: "وزن الجسم", diff: "متوسط", venue: "home", src: A + "exercise-library/306/burpee/",
    ar: { name: "بيربي", d: "حركة جسم كامل: نزول لوضع الضغط وقفزة لفوق. مجهود عالي، ابدأ بتكرارات قليلة.",
      i: ["قف مستقيم وانزل بإيدك على الأرض تحت الكتف.", "ارجع بالرجلين لورا لوضع البلانك والجسم خط مستقيم.", "ارجع بالرجلين لقرب الإيدين وقف بسرعة.", "اقفز لفوق وإيدك فوق راسك وانزل بمرونة وكرر."],
      setup: "اعمل الحركة على سطح مش زلق. لو صعبة اعمل نسخة بدون قفزة أو بدون ضغط.", feel: "نبض سريع جدًا وتعب في الصدر والرجلين والكتف.", mistakes: ["نزول الحوض في البلانك.", "قفزة عشوائية على ركب مفرودة.", "سرعة بتضيّع الشكل."] },
    en: { name: "Burpee", d: "A full-body move: drop to a push-up position and jump up. High effort, so start with few reps.",
      i: ["Stand tall and lower your hands to the floor under your shoulders.", "Step or jump your feet back into a plank, body in a straight line.", "Bring your feet back near your hands and stand quickly.", "Jump up with your arms overhead, land softly and repeat."],
      setup: "Use a non-slip surface. If it is too hard, do a version without the jump or without the push-up.", feel: "A very fast pulse and fatigue in the chest, legs and shoulders.", mistakes: ["Hips sagging in the plank.", "A sloppy jump with locked knees.", "Speed that wrecks form."] } }),
  R("shadow-boxing", { label: "كارديو", sec: "كتف، كور", sets: 4, reps: 120, eq: "وزن الجسم", diff: "مبتدئ", venue: "home", src: A + "blog/5472/boxing-inspired-workout/",
    ar: { name: "شادو بوكسنج", d: "لكمات في الهوا مع حركة قدم خفيفة. كارديو مرن تقدر تبدأه بمجهود خفيف. المدة بالثواني.",
      i: ["قف بوضع الحارس: قبضتين عند الدقن والكوع للضلوع وركب مثنية شوية.", "لكّم لقدام بصدّ مستقيم وارجع للحارس بسرعة.", "بدّل الإيدين وحرك القدمين بخفة على مشط القدم.", "ارتاح 30 إلى 60 ثانية بين الجولات."],
      setup: "مساحة فاضية حواليك. ما تفرد الكوع لآخره بعنف في الهوا.", feel: "نبض أسرع وشغل في الكتف والكور والرجلين.", mistakes: ["فرد الكوع بقوة (بيتعب المفصل).", "القدمين ثابتين من غير حركة.", "نزول الإيد الحارسة."] },
    en: { name: "Shadow Boxing", d: "Punching the air with light footwork. Flexible cardio that you can start at an easy effort. Time is in seconds.",
      i: ["Stand in a guard: fists by the chin, elbows to the ribs, knees slightly bent.", "Punch straight forward and return to the guard quickly.", "Alternate hands and move your feet lightly on the balls of your feet.", "Rest 30 to 60 seconds between rounds."],
      setup: "Clear space around you. Do not snap the elbow to a hard lockout in the air.", feel: "A faster pulse and work in the shoulders, core and legs.", mistakes: ["Snapping the elbow straight (stresses the joint).", "Feet planted with no movement.", "Dropping the guard hand."] } }),
  R("sprint-intervals", { label: "كارديو", sec: "أرجل", sets: 6, reps: 30, eq: "وزن الجسم", diff: "متقدم", venue: "gym", src: A + "continuing-education/certified/october-2025/8977/14-minute-interval-workouts-vo2-pyramids-hills-and-sprint-circuits/",
    ar: { name: "عدو سريع بالفترات (Sprints)", d: "عدو بأقصى مجهود لمدة قصيرة وبعدها راحة كاملة. مجهود عالي جدًا ومش للمبتدئين. المدة بالثواني.",
      i: ["سخّن 5 إلى 10 دقايق بجري خفيف وحركات تسخين.", "اعدو 30 ثانية بمجهود قريب من أقصى ما عندك على سطح مستوي.", "امشي أو ارتاح 90 ثانية لحد ما نفسك يهدا.", "كرر عدد الجولات المكتوب وبعدين قلل السرعة 5 دقايق."],
      setup: "ممنوع من غير تسخين كويس. استخدم سطح مستوي ونعل ثابت. لو عندك مشكلة في الركبة أو الفخذ الخلفي اختار عدو أخف.", feel: "نبض عالي ونفس سريع جدًا وتعب واضح في الرجلين. أي شد حاد في الفخذ الخلفي معناه توقف.", mistakes: ["عدو بأقصى سرعة من غير تسخين.", "راحة قصيرة بتخلي الجودة تقع.", "جولات كتير في الأسبوع الأول."] },
    en: { name: "Sprint Intervals", d: "Short all-out runs followed by full rest. Very demanding and not for beginners. Time is in seconds.",
      i: ["Warm up for 5 to 10 minutes with easy jogging and drills.", "Sprint for 30 seconds at close to your maximum effort on a flat surface.", "Walk or rest for 90 seconds until your breathing settles.", "Repeat for the listed rounds, then cool down for 5 minutes."],
      setup: "Never without a good warm-up. Use a flat surface and stable shoes. If you have a knee or hamstring problem, choose a gentler sprint effort.", feel: "A high pulse, very fast breathing and clear leg fatigue. Any sharp hamstring pull means stop.", mistakes: ["Sprinting at top speed with no warm-up.", "Short rests that make quality collapse.", "Too many rounds in the first week."] } }),
];
const mk = (d) => ({ id: d.id, name: d.ar.name, muscle: "cardio", muscleLabel: d.label, secondary: d.sec, sets: d.sets, reps: d.reps, unit: d.id === "burpees" ? "reps" : "sec",
  custom: false, equipment: d.eq, difficulty: d.diff, venue: d.venue, description: d.ar.d, instructions: d.ar.i });
export const CARDIO_EXERCISES_44 = DATA.map(mk);
export const CARDIO_EXERCISES_44_EN = Object.fromEntries(DATA.map((d) => [d.id, { n: d.en.name, d: d.en.d, i: d.en.i }]));
export const CARDIO_GUIDES_44 = Object.fromEntries(DATA.map((d) => [d.id, { source: d.src,
  ar: { summary: d.ar.d, setup: d.ar.setup, steps: d.ar.i, feel: d.ar.feel, mistakes: d.ar.mistakes, safety: SAFE.ar },
  en: { summary: d.en.d, setup: d.en.setup, steps: d.en.i, feel: d.en.feel, mistakes: d.en.mistakes, safety: SAFE.en } }]));

const d = (title, rows) => ({ title, exerciseIds: rows.map((r) => r[0]), plan: Object.fromEntries(rows.map(([id, sets, reps]) => [id, { sets, reps }])) });
// Intensity words used in the program copy: moderate = you can talk but not sing (talk test), about 5-6 out of 10 effort.
export const CARDIO_TEMPLATES_44 = {
  "cardio-base-3": [
    d("مشي 20 دقيقة", [["treadmill-brisk-walk", 1, 1200]]),
    d("عجلة 25 دقيقة", [["upright-stationary-bike", 1, 1500]]),
    d("إليبتيكال 25 دقيقة", [["elliptical-cross-trainer", 1, 1500]]),
  ],
  "cardio-intervals-3": [
    d("فترات سير", [["treadmill-brisk-walk", 1, 300], ["treadmill-run", 6, 60], ["incline-treadmill-walk", 1, 300]]),
    d("فترات عجلة وتجديف", [["upright-stationary-bike", 1, 300], ["rowing-ergometer", 6, 60], ["elliptical-cross-trainer", 1, 300]]),
    d("فترات حبل", [["treadmill-brisk-walk", 1, 300], ["jump-rope", 6, 30], ["shadow-boxing", 3, 60]]),
  ],
  "cardio-conditioning-3": [
    d("كوندشننج 1", [["jump-rope", 4, 60], ["burpees", 4, 8], ["mountain-climbers", 3, 30], ["shadow-boxing", 3, 90]]),
    d("كوندشننج 2", [["rowing-ergometer", 4, 120], ["stair-climber", 3, 180], ["burpees", 3, 8], ["mountain-climbers", 3, 30]]),
    d("كوندشننج 3", [["sprint-intervals", 6, 30], ["jump-rope", 4, 60], ["shadow-boxing", 4, 90]]),
  ],
};
const NOTE_AR = " حرق الدهون بيحصل في الجسم كله مش في مكان واحد، فمفيش كارديو بيحرق دهون البطن أو الفخذ بالتحديد. ";
const NOTE_EN = " Fat loss happens across the whole body, not in one spot, so no cardio burns belly or thigh fat specifically. ";
export const CARDIO_PROGRAMS_44 = [
  { id: "cardio-base-3", goal: "cardio", name: "كارديو للمبتدئين: قاعدة اللياقة", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع", only: "both",
    dayChips: ["مشي 20 دقيقة", "عجلة 25 دقيقة", "إليبتيكال 25 دقيقة"],
    desc: "3 جلسات بمجهود متوسط: تتنفس أسرع وتقدر تتكلم لكن مش تغني (اختبار الكلام). حوالي 65 دقيقة في الأسبوع بداية، وتوصل بالتدريج لـ 150 دقيقة أو أكتر في الأسبوع لأن ده الحد اللي منظمة الصحة العالمية بتنصح بيه (150 إلى 300 دقيقة متوسطة). زوّد 5 دقايق للجلسة كل أسبوع أو اتنين لو مرتاح: السرعة دي اختيارنا الحذر مش رقم من دراسة." + NOTE_AR + "قلل المجهود لو حسيت بألم." },
  { id: "cardio-intervals-3", goal: "cardio", name: "كارديو فترات لخسارة الدهون", level: "متوسط", daysPerWeek: "3 أيام / أسبوع", only: "both",
    dayChips: ["فترات سير", "فترات عجلة وتجديف", "فترات حبل"],
    desc: "3 جلسات: تسخين 5 دقايق وبعدها 6 جولات مجهود عالي (حوالي 8 من 10، مش قادر تتكلم) كل جولة 30 إلى 60 ثانية مع راحة أو مشي هادي 1 إلى 2 دقيقة، وبعدها تهدئة. الأدلة: الفترات العالية والكارديو المتوسط المستمر نزّلوا الدهون بنفس الدرجة تقريبًا، لكن الفترات أخدت وقت أقل بحوالي 40% (Wewege 2017). يعني الفترات توفر وقت، مش حرق دهون أكتر. الجري خلّى النتايج أوضح، لكن العجلة ما نزّلتش دهون في الدراسات. دي دراسات قصيرة المدة." + NOTE_AR + "الكارديو الصايم مفيش دليل إنه أحسن: دراسة 4 أسابيع على 20 بنت ما لقيتش فرق بين الصايم وغير الصايم (Schoenfeld 2014)، والأدلة قليلة جدًا ومش عند الرجال هنا. اللي بيفرق عجز السعرات الكلي. لو عندك مشاكل قلب أو ضغط استشير دكتور قبل المجهود العالي." },
  { id: "cardio-conditioning-3", goal: "cardio", name: "كارديو كوندشننج (لياقة وتحمل)", level: "متقدم", daysPerWeek: "3 أيام / أسبوع", only: "both",
    dayChips: ["كوندشننج 1", "كوندشننج 2", "كوندشننج 3"],
    desc: "3 جلسات بتبني التحمل والقدرة الهوائية بمجهود عالي: حبل وبيربي وتجديف وسلم وعدو. ده برنامج مختلط للجسم كله. دراسات العدو السريع (SIT) بتبين تحسن في VO2max في تدخلات قصيرة (2 إلى 8 أسابيع) (Sloth 2013)، لكنها قصيرة المدة. ابدأه بعد ما تخلص برنامج القاعدة، وسيب يوم راحة بين الجلسات. قلل الجولات لو بتحس بألم في الركبة أو الفخذ الخلفي." + NOTE_AR },
];
export const CARDIO_PROGRAMS_44_EN = {
  "cardio-base-3": { name: "Cardio for Beginners: Base Fitness", level: "Beginner", daysPerWeek: "3 days / week", dayChips: ["Walk 20 min", "Bike 25 min", "Elliptical 25 min"],
    desc: "Three moderate sessions: you breathe faster and can talk but not sing (the talk test). About 65 minutes a week at the start, building gradually toward 150 minutes or more, the lower end of the World Health Organization range (150 to 300 minutes of moderate activity). Add 5 minutes per session every week or two if it feels easy. That rate is our cautious choice, not a number from a trial." + NOTE_EN + "Cut the effort if anything hurts." },
  "cardio-intervals-3": { name: "Interval Cardio for Fat Loss", level: "Intermediate", daysPerWeek: "3 days / week", dayChips: ["Treadmill intervals", "Bike and rowing intervals", "Rope intervals"],
    desc: "Three sessions: a 5 minute warm-up, then 6 hard rounds (about 8 out of 10, you cannot talk) of 30 to 60 seconds with 1 to 2 minutes of easy walking or rest, then a cool-down. Evidence: high-intensity intervals and moderate continuous cardio reduced body fat about equally, but the intervals took about 40% less time (Wewege 2017). So intervals save time, they do not burn more fat. Running showed clearer effects than cycling, which did not reduce fat in those trials. These are short trials." + NOTE_EN + "Fasted cardio is not shown to be better: a 4-week trial in 20 young women found no difference between fasted and fed (Schoenfeld 2014). Evidence is very thin and not in men here. Total calorie deficit is what counts. If you have heart or blood pressure problems, see a doctor before hard efforts." },
  "cardio-conditioning-3": { name: "Cardio Conditioning (Fitness & Endurance)", level: "Advanced", daysPerWeek: "3 days / week", dayChips: ["Conditioning 1", "Conditioning 2", "Conditioning 3"],
    desc: "Three high-effort sessions that build endurance and aerobic power: rope, burpees, rowing, stairs and sprints. This is a mixed whole-body program. Sprint interval training studies show VO2max gains in short interventions of 2 to 8 weeks (Sloth 2013), but they are short in duration. Start it after finishing the base program and leave a rest day between sessions. Cut the rounds if you feel knee or hamstring pain." + NOTE_EN },
};
