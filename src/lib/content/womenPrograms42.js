// Release 42 women's programs. Design rules and sources: docs/women-expansion-42-sources.md.
// Per-day limits (<=6 exercises, <=22 sets) follow PROGRAM_DAY_LIMITS in the store.
const d = (title, rows) => ({ title, exerciseIds: rows.map((r) => r[0]), plan: Object.fromEntries(rows.map(([id, sets, reps]) => [id, { sets, reps }])) });
export const WOMEN_TEMPLATES_42 = {
  "w-upper-lower-4": [
    d("علوي 1", [["w-incline-db-press", 4, 8], ["w-lat-pulldown", 4, 8], ["w-shoulder-press", 3, 10], ["w-seated-cable-row", 3, 10], ["w-lateral-raise", 3, 15], ["w-triceps-pushdown", 2, 12]]),
    d("سفلي 1", [["w-goblet-squat", 4, 8], ["w-hip-thrust", 4, 8], ["w-db-rdl", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 12], ["w-plank", 2, 30]]),
    d("علوي 2", [["w-machine-chest-press", 4, 10], ["w-chest-supported-db-row", 4, 10], ["w-assisted-pullup", 3, 8], ["w-rear-delt-raise", 3, 15], ["w-dumbbell-curl", 3, 12], ["w-overhead-triceps-ext", 3, 12]]),
    d("سفلي 2", [["w-glute-leg-press", 4, 10], ["w-bulgarian-split-squat", 3, 8], ["w-db-rdl", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 15], ["w-dead-bug", 2, 10]]),
  ],
  "w-strength-3": [
    d("قوة A", [["w-barbell-squat", 4, 5], ["w-barbell-bench-press", 4, 5], ["w-barbell-row", 4, 6], ["w-hip-thrust", 3, 8], ["w-plank", 2, 30]]),
    d("قوة B", [["w-barbell-deadlift", 3, 5], ["w-shoulder-press", 4, 6], ["w-assisted-pullup", 3, 6], ["w-reverse-lunge", 3, 8], ["w-pallof-press", 2, 10]]),
    d("قوة C", [["w-barbell-squat", 3, 5], ["w-barbell-bench-press", 3, 5], ["w-barbell-row", 3, 6], ["w-hip-thrust", 3, 8], ["w-dead-bug", 2, 10]]),
  ],
  "w-fat-loss-4": [
    d("جسم كامل 1", [["w-goblet-squat", 3, 10], ["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-db-rdl", 3, 10], ["w-plank", 2, 30]]),
    d("جسم كامل 2", [["w-glute-leg-press", 3, 12], ["w-shoulder-press", 3, 10], ["w-lat-pulldown", 3, 10], ["w-hip-thrust", 3, 10], ["w-treadmill-walk", 1, 900]]),
    d("جسم كامل 3", [["w-bulgarian-split-squat", 3, 8], ["w-incline-db-press", 3, 10], ["w-seated-cable-row", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-face-pull", 2, 15]]),
    d("جسم كامل 4", [["w-reverse-lunge", 3, 10], ["w-machine-chest-press", 3, 10], ["w-chest-supported-db-row", 3, 10], ["w-db-rdl", 3, 10], ["w-dead-bug", 2, 10]]),
  ],
  "w-upper-focus-3": [
    d("دفع: صدر وأكتاف", [["w-incline-pushup", 3, 10], ["w-dumbbell-floor-press", 3, 10], ["w-shoulder-press", 3, 10], ["w-lateral-raise", 3, 15], ["w-overhead-triceps-ext", 3, 12]]),
    d("سحب: ظهر وبايسبس", [["w-one-arm-db-row", 4, 10], ["w-chest-supported-db-row", 3, 10], ["w-rear-delt-raise", 3, 15], ["w-face-pull", 3, 15], ["w-hammer-curl", 3, 12]]),
    d("علوي كامل وكور", [["w-incline-db-press", 3, 10], ["w-lat-pulldown", 3, 10], ["w-dumbbell-scaption", 3, 12], ["w-seated-cable-row", 3, 10], ["w-dumbbell-curl", 2, 12], ["w-dead-bug", 2, 10]]),
  ],
  "w-region-legs-2": [
    d("أرجل وأرداف 1", [["w-goblet-squat", 4, 8], ["w-hip-thrust", 4, 8], ["w-db-rdl", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 12]]),
    d("أرجل وأرداف 2", [["w-glute-leg-press", 4, 10], ["w-bulgarian-split-squat", 3, 8], ["w-db-rdl", 3, 10], ["w-reverse-lunge", 3, 10], ["w-standing-calf-raise", 3, 15]]),
  ],
  "w-region-core-2": [
    d("كور 1", [["w-plank", 3, 30], ["w-dead-bug", 3, 10], ["w-pallof-press", 3, 10]]),
    d("كور 2", [["w-dead-bug", 3, 10], ["w-supine-heel-tap", 3, 12], ["w-plank", 3, 30]]),
  ],
  "w-region-arms-2": [
    d("ذراعين وأكتاف 1", [["w-shoulder-press", 3, 10], ["w-dumbbell-curl", 3, 12], ["w-overhead-triceps-ext", 3, 12], ["w-lateral-raise", 3, 15], ["w-rear-delt-raise", 3, 15]]),
    d("ذراعين وأكتاف 2", [["w-dumbbell-scaption", 3, 12], ["w-hammer-curl", 3, 12], ["w-triceps-pushdown", 3, 12], ["w-lateral-raise", 3, 15], ["w-face-pull", 3, 15]]),
  ],
};
export const WOMEN_PROGRAMS_42 = [
  { id: "w-region-legs-2", goal: "fitness", name: "أرجل وأرداف (منطقة)", level: "متوسط", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["أرجل وأرداف 1", "أرجل وأرداف 2"],
    desc: "قوّي وشكّل عضلات الأرجل والأرداف: الفخذ الأمامي والخلفي والأرداف والسمانة، يومين في الأسبوع. ده برنامج مختلط للأرجل والأرداف مع بعض لأن نفس الحركات بتشغّلهم مع بعض. حرق الدهون بيحصل في الجسم كله مش في مكان واحد، فكمّليه ببرنامج الجسم الكامل وعجز بسيط في السعرات. أضيفي وزن بسيط لما توصلي لآخر التكرارات في كل المجموعات." },
  { id: "w-region-core-2", goal: "fitness", name: "بطن وكور (منطقة)", level: "مبتدئ", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["كور 1", "كور 2"],
    desc: "قوّي وشكّل عضلات البطن والكور بحركات ثبات وتحكم. تمارين البطن بتقوّي العضلة، لكنها مش بتحرق دهون البطن بالتحديد: دراسة 6 أسابيع تمارين بطن ما نقصتش دهون البطن (Vispute 2011). لخسارة الدهون اعتمدي على برنامج الجسم الكامل والأكل. أضيفيه جنب برنامجك الأساسي، مش بدله." },
  { id: "w-region-arms-2", goal: "fitness", name: "ذراعين وأكتاف (منطقة)", level: "مبتدئ", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["ذراعين وأكتاف 1", "ذراعين وأكتاف 2"],
    desc: "قوّي وشكّل عضلات الذراعين والأكتاف: بايسبس وترايسبس وأكتاف أمامية وجانبية وخلفية، يومين في الأسبوع. ده برنامج مختلط للذراعين والأكتاف. تقوية الذراع مش بتحرق دهون الذراع بالتحديد، الدهون بتنزل من الجسم كله. كمّليه ببرنامج أساسي للجسم كله." },
  { id: "w-upper-lower-4", goal: "strength", name: "علوي وسفلي للبنات", level: "متوسط", daysPerWeek: "4 أيام / أسبوع", only: "female",
    dayChips: ["علوي 1", "سفلي 1", "علوي 2", "سفلي 2"],
    desc: "4 أيام: علوي وسفلي مرتين في الأسبوع، يعني كل عضلة بتتدرب مرتين. تمارين مركبة الأول وبعدها العزل، بعدد تكرارات 8 إلى 15 ومجموعات قريبة من التعب مع ترك تكرار أو اتنين. استراحة 2 إلى 3 دقايق بين المجموعات التقيلة. لما تكملي الرقم الأعلى من التكرارات في كل المجموعات، زوّدي الوزن 2 إلى 10%." },
  { id: "w-strength-3", goal: "strength", name: "قوة للبنات", level: "متوسط", daysPerWeek: "3 أيام / أسبوع", only: "female",
    dayChips: ["قوة A", "قوة B", "قوة C"],
    desc: "3 أيام جسم كامل على الحركات الأساسية بتكرارات قليلة (5 إلى 6) وأوزان تقيلة نسبيًا، واستراحة 3 دقايق على الأقل بين مجموعات الحركات التقيلة. لو لسه بتبدأي ابدئي بأوزان أخف وتكرارات 8 إلى 12 لحد ما تتقني الحركات. لما تعملي التكرارات المطلوبة وزيادة تكرار أو اتنين، زوّدي الوزن 2 إلى 10%. اتعلمي السكوات والديدلفت مع مدربة أول مرة." },
  { id: "w-fat-loss-4", goal: "cut", name: "تنشيف وحرق دهون للبنات", level: "مبتدئ", daysPerWeek: "4 أيام / أسبوع", only: "female",
    dayChips: ["جسم كامل 1", "جسم كامل 2", "جسم كامل 3", "جسم كامل 4"],
    desc: "حديد للجسم كله 4 أيام بحجم معتدل عشان تحافظي على عضلاتك وانتي بتخسي دهون. حرق الدهون بيجي من عجز السعرات، والتمرين بيحافظ على العضلات. عجز بسيط (أقل من حوالي 500 سعر في اليوم) بيحافظ على العضلات أكتر، والبروتين حوالي 1.6 جرام لكل كيلو من وزنك. تمارين البطن مش بتحرق دهون البطن بالذات، فهي قليلة هنا." },
  { id: "w-upper-focus-3", goal: "fitness", name: "علوي للبنات", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع", only: "female",
    dayChips: ["دفع: صدر وأكتاف", "سحب: ظهر وبايسبس", "علوي كامل وكور"],
    desc: "برنامج للجزء العلوي: صدر وظهر وأكتاف وذراعين، كل عضلة مرتين في الأسبوع. بدمبل وبنش وكابل وتقدري تعمليه في البيت بدمبلز. مفيش تقوية لمكان واحد من غير الباقي، فكملي بيه برنامج أرجل مرتين في الأسبوع. ابدئي بتكرارات مريحة، ولما تعملي 12 تكرار بسهولة في كل المجموعات زوّدي الوزن شوية." },
];
export const WOMEN_PROGRAMS_42_EN = {
  "w-region-legs-2": { name: "Legs & Glutes (area)", level: "Intermediate", daysPerWeek: "2 days / week", dayChips: ["Legs & glutes 1", "Legs & glutes 2"],
    desc: "Strengthen and shape the muscles of the legs and glutes: quads, hamstrings, glutes and calves, two days a week. This is a mixed legs-and-glutes program because the same lifts train them together. Fat loss happens across the whole body, not in one spot, so pair it with full-body training and a small calorie deficit. Add a little load once you reach the top reps on every set." },
  "w-region-core-2": { name: "Abs & Core (area)", level: "Beginner", daysPerWeek: "2 days / week", dayChips: ["Core 1", "Core 2"],
    desc: "Strengthen and shape the muscles of the abs and core with bracing and control work. Ab exercises build the muscle but do not burn belly fat specifically: six weeks of ab training did not reduce abdominal fat (Vispute 2011). Use a full-body program and your food for fat loss. Add this next to your main program, not instead of it." },
  "w-region-arms-2": { name: "Arms & Shoulders (area)", level: "Beginner", daysPerWeek: "2 days / week", dayChips: ["Arms & shoulders 1", "Arms & shoulders 2"],
    desc: "Strengthen and shape the muscles of the arms and shoulders: biceps, triceps and the front, side and rear shoulder, two days a week. This is a mixed arms-and-shoulders program. Training the arm does not burn fat from the arm, fat comes off the whole body. Pair it with a main full-body program." },
  "w-upper-lower-4": { name: "Upper / Lower for Women", level: "Intermediate", daysPerWeek: "4 days / week", dayChips: ["Upper 1", "Lower 1", "Upper 2", "Lower 2"],
    desc: "Four days: upper and lower twice a week, so every muscle is trained twice. Compound lifts first, then isolation, in the 8 to 15 rep range with sets stopped about one or two reps short of failure. Rest 2 to 3 minutes between heavy sets. When you reach the top of the rep range on every set, add 2 to 10% load." },
  "w-strength-3": { name: "Strength for Women", level: "Intermediate", daysPerWeek: "3 days / week", dayChips: ["Strength A", "Strength B", "Strength C"],
    desc: "Three full-body days on the foundation lifts with low reps (5 to 6) and relatively heavy loads, resting at least 3 minutes between heavy sets. If you are new, start lighter with 8 to 12 reps until you own the movements. When you hit the target reps plus one or two extra, add 2 to 10% load. Learn the squat and deadlift with a coach the first time." },
  "w-fat-loss-4": { name: "Fat Loss for Women", level: "Beginner", daysPerWeek: "4 days / week", dayChips: ["Full body 1", "Full body 2", "Full body 3", "Full body 4"],
    desc: "Full-body lifting four days a week at moderate volume to keep your muscle while losing fat. Fat loss comes from the calorie deficit; lifting helps protect muscle. A small deficit (under about 500 kcal a day) protects muscle better, and protein of about 1.6 g per kg body weight. Ab exercises do not burn belly fat specifically, so core work is small here." },
  "w-upper-focus-3": { name: "Upper Body for Women", level: "Beginner", daysPerWeek: "3 days / week", dayChips: ["Push: chest & shoulders", "Pull: back & biceps", "Full upper & core"],
    desc: "An upper-body program: chest, back, shoulders and arms, each trained twice a week. Dumbbells, bench and cable, and it can be done at home with dumbbells. Pair it with a lower-body program twice a week. Start with comfortable reps and add a little weight once 12 reps feel easy on every set." },
};
