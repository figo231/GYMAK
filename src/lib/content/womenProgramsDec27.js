// Women's section expansion, 2026-12-27: four programs that fill the gaps in the
// women's catalog (no bulking program at all, no 2-day-a-week option, no
// four-day home plan, no five-day advanced plan).
// Design rules and sources: docs/women-expansion-dec27-sources.md.
// Per-day limits (<=6 exercises, <=22 sets, <=5 leg exercises) follow
// PROGRAM_DAY_LIMITS in the store. Every exercise id here is a women-only
// exercise that already ships with its own images and guide.
const d = (title, rows) => ({ title, exerciseIds: rows.map((r) => r[0]), plan: Object.fromEntries(rows.map(([id, sets, reps]) => [id, { sets, reps }])) });

export const WOMEN_TEMPLATES_DEC27 = {
  "w-bulk-4": [
    d("علوي: دفع وسحب", [["w-incline-db-press", 4, 8], ["w-lat-pulldown", 4, 8], ["w-shoulder-press", 3, 10], ["w-seated-cable-row", 3, 10], ["w-lateral-raise", 3, 15], ["w-dumbbell-curl", 3, 12]]),
    d("سفلي: أرداف وفخذ", [["w-goblet-squat", 4, 10], ["w-hip-thrust", 4, 8], ["w-db-rdl", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 15]]),
    d("علوي: صدر وظهر", [["w-barbell-bench-press", 4, 8], ["w-barbell-row", 4, 8], ["w-assisted-pullup", 3, 8], ["w-incline-db-press", 3, 10], ["w-face-pull", 3, 15], ["w-overhead-triceps-ext", 3, 12]]),
    d("سفلي: فخذ وأرداف", [["w-hip-thrust", 4, 10], ["w-bulgarian-split-squat", 3, 10], ["w-glute-leg-press", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 12]]),
  ],
  "w-bulk-glutes-5": [
    d("أرداف تقيل", [["w-hip-thrust", 4, 8], ["w-barbell-squat", 4, 6], ["w-bulgarian-split-squat", 3, 8], ["w-hip-abductor", 3, 15], ["w-standing-calf-raise", 3, 12]]),
    d("علوي أ", [["w-incline-db-press", 4, 8], ["w-assisted-pullup", 3, 8], ["w-seated-cable-row", 3, 10], ["w-lateral-raise", 3, 15], ["w-overhead-triceps-ext", 3, 12]]),
    d("فخذ خلفي وأرداف", [["w-barbell-deadlift", 3, 5], ["w-db-rdl", 3, 10], ["w-glute-leg-press", 3, 12], ["w-seated-leg-curl", 3, 12], ["w-cable-kickback", 3, 15]]),
    d("علوي ب", [["w-machine-chest-press", 4, 10], ["w-chest-supported-db-row", 4, 10], ["w-shoulder-press", 3, 10], ["w-face-pull", 3, 15], ["w-dumbbell-curl", 3, 12]]),
    d("أرداف في البيت وكور", [["single-leg-glute-bridge", 3, 12], ["frog-pump", 3, 20], ["donkey-kicks", 3, 15], ["fire-hydrant", 3, 15], ["w-plank", 3, 30]]),
  ],
  "w-beginner-2": [
    d("جسم كامل أ", [["w-goblet-squat", 3, 10], ["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-db-rdl", 3, 10], ["w-plank", 2, 30]]),
    d("جسم كامل ب", [["curtsy-lunge", 3, 10], ["knee-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["single-leg-glute-bridge", 3, 12], ["standing-oblique-crunch", 3, 15]]),
  ],
  "w-home-dumbbell-4": [
    d("سفلي بدمبل", [["w-goblet-squat", 3, 10], ["w-db-rdl", 3, 10], ["step-up-db", 3, 10], ["sumo-squat-db", 3, 12], ["w-standing-calf-raise", 3, 15]]),
    d("علوي بدمبل", [["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-rear-delt-raise", 3, 15], ["w-hammer-curl", 3, 12], ["w-overhead-triceps-ext", 3, 12]]),
    d("أرداف وكور في البيت", [["single-leg-glute-bridge", 3, 12], ["frog-pump", 3, 20], ["curtsy-lunge", 3, 10], ["w-dead-bug", 3, 10], ["w-plank", 2, 30]]),
    d("جسم كامل بدمبل", [["sumo-squat-db", 3, 12], ["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-db-rdl", 3, 10], ["standing-oblique-crunch", 3, 15]]),
  ],
};

export const WOMEN_PROGRAMS_DEC27 = [
  { id: "w-bulk-4", goal: "bulk", name: "تضخيم للبنات", level: "متوسط", daysPerWeek: "4 أيام / أسبوع", only: "female",
    dayChips: ["علوي: دفع وسحب", "سفلي: أرداف وفخذ", "علوي: صدر وظهر", "سفلي: فخذ وأرداف"],
    desc: "برنامج تضخيم 4 أيام: علوي وسفلي مرتين في الأسبوع، وكل عضلة بتاخد حوالي 10 لـ20 مجموعة في الأسبوع. التكرارات 8 لـ12 ومجموعات قريبة من التعب مع ترك تكرار أو اتنين، واستراحة 2 لـ3 دقايق على الحركات التقيلة. فائض سعرات بسيط وبروتين حوالي 1.6 جرام لكل كيلو من وزنك. لما توصلي أعلى رقم في التكرارات في كل المجموعات، زوّدي الوزن 2 لـ10%. مفيش تمرين بيضخّم مكان واحد، فالشغل موزّع على الجسم كله." },
  { id: "w-bulk-glutes-5", goal: "bulk", name: "تضخيم الأرداف 5 أيام", level: "متقدم", daysPerWeek: "5 أيام / أسبوع", only: "female",
    dayChips: ["أرداف تقيل", "علوي أ", "فخذ خلفي وأرداف", "علوي ب", "أرداف في البيت وكور"],
    desc: "5 أيام للي عايزة أكبر حجم في الأرداف مع جسم متوازن: 3 أيام تركيز على الأرداف والفخذ ويومين علوي. الأرداف بتاخد حوالي 15 مجموعة في الأسبوع والعلوي 10 لـ14 لكل مجموعة عضلية. الحركات التقيلة الأول، وتكرارات 6 لـ12، وزيادة وزن 2 لـ10% لما توصلي آخر التكرارات. محتاج خبرة سنة على الأقل في الجيم، والحركات بالبار تتعلميها مع مدربة أول مرة." },
  { id: "w-beginner-2", goal: "fitness", name: "يومين في الأسبوع للبنات", level: "مبتدئ", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["جسم كامل أ", "جسم كامل ب"],
    desc: "لو مش فاضية غير يومين: برنامج جسم كامل في البيت بوزن الجسم ودمبل خفيف. يومين في الأسبوع كفاية لبداية كويسة لما كل يوم ياخد الجسم كله، وحطي اليومين بعيد عن بعض (مثلاً الاثنين والخميس). ابدئي بتكرارات مريحة وزوّدي تكرار أو وزن كل أسبوع. للسحب محتاجة دمبل خفيف أو شنطة فيها كتب." },
  { id: "w-home-dumbbell-4", goal: "fitness", name: "البيت بدمبل 4 أيام", level: "مبتدئ", daysPerWeek: "4 أيام / أسبوع", only: "female",
    dayChips: ["سفلي بدمبل", "علوي بدمبل", "أرداف وكور في البيت", "جسم كامل بدمبل"],
    desc: "4 أيام في البيت بدمبل واحد أو اتنين (أو شنطة فيها كتب وزجاجتين مية لو مفيش دمبل): يومين سفلي وعلوي، ويوم أرداف وكور، ويوم جسم كامل. كل حركة 3 مجموعات، ولما تعملي آخر التكرارات بسهولة زوّدي الوزن شوية. اليومين السفليين مش ورا بعض عشان الأرجل ترتاح." },
];

export const WOMEN_PROGRAMS_DEC27_EN = {
  "w-bulk-4": { name: "Building for Women", level: "Intermediate", daysPerWeek: "4 days / week", dayChips: ["Upper: push & pull", "Lower: glutes & thighs", "Upper: chest & back", "Lower: thighs & glutes"],
    desc: "A four-day building program: upper and lower twice a week, with each muscle getting about 10 to 20 sets a week. Reps of 8 to 12 with sets stopped about one or two reps short of failure, resting 2 to 3 minutes on the heavy lifts. A small calorie surplus and about 1.6 g of protein per kg of body weight. When you reach the top of the rep range on every set, add 2 to 10% load. No exercise builds one spot, so the work is spread across the body." },
  "w-bulk-glutes-5": { name: "Glute Building, 5 Days", level: "Advanced", daysPerWeek: "5 days / week", dayChips: ["Heavy glutes", "Upper A", "Hamstrings & glutes", "Upper B", "Home glutes & core"],
    desc: "Five days for more glute size with a balanced body: three days focused on glutes and thighs and two upper days. The glutes get about 15 sets a week and the upper body 10 to 14 per muscle group. Heavy lifts first, reps of 6 to 12, adding 2 to 10% load when you reach the top reps. It expects at least a year of gym experience, and learn the barbell lifts with a trainer the first time." },
  "w-beginner-2": { name: "Two Days a Week for Women", level: "Beginner", daysPerWeek: "2 days / week", dayChips: ["Full body A", "Full body B"],
    desc: "If you only have two days: a full-body home program with bodyweight and a light dumbbell. Two days a week is enough for a good start when each day covers the whole body, and keep the two days apart (Monday and Thursday, for example). Start with comfortable reps and add a rep or a little weight each week. For the row you need a light dumbbell or a backpack with books." },
  "w-home-dumbbell-4": { name: "Home with Dumbbells, 4 Days", level: "Beginner", daysPerWeek: "4 days / week", dayChips: ["Lower with dumbbells", "Upper with dumbbells", "Glutes & core at home", "Full body with dumbbells"],
    desc: "Four days at home with one or two dumbbells (or a backpack with books and two water bottles if you have none): two lower and upper days, one glutes-and-core day, and one full-body day. Three sets per exercise, and when the top reps feel easy add a little weight. The two lower days are not back to back so your legs recover." },
};
