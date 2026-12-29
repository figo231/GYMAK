// Women's section, round 3 (2026-12-29): four programs built only from exercises
// that already ship, so nothing new has to be drawn.
// Sources and reasoning: docs/women-expansion3-dec29-sources.md.
// Per-day limits follow PROGRAM_DAY_LIMITS in the store (6 exercises, 22 sets, 5 leg exercises).
const d = (title, rows) => ({ title, exerciseIds: rows.map((r) => r[0]), plan: Object.fromEntries(rows.map(([id, sets, reps]) => [id, { sets, reps }])) });

export const WOMEN_TEMPLATES_DEC29 = {
  "w-upper-lower-3": [
    d("علوي", [["w-incline-db-press", 4, 8], ["w-lat-pulldown", 4, 8], ["w-shoulder-press", 3, 10], ["w-seated-cable-row", 3, 10], ["w-lateral-raise", 3, 15]]),
    d("سفلي", [["w-goblet-squat", 4, 8], ["w-hip-thrust", 4, 8], ["w-db-rdl", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-standing-calf-raise", 3, 12]]),
    d("جسم كامل", [["w-glute-leg-press", 3, 10], ["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-face-pull", 3, 15], ["w-plank", 2, 30]]),
  ],
  "w-gym-2": [
    d("جيم أ", [["w-goblet-squat", 3, 10], ["w-lat-pulldown", 3, 10], ["w-machine-chest-press", 3, 12], ["w-hip-abductor", 3, 15], ["w-plank", 2, 30]]),
    d("جيم ب", [["w-glute-leg-press", 3, 10], ["w-seated-cable-row", 3, 10], ["w-shoulder-press", 3, 10], ["w-seated-leg-curl", 3, 12], ["w-dead-bug", 2, 10]]),
  ],
  "w-return-2": [
    d("رجوع أ", [["w-goblet-squat", 2, 12], ["w-incline-pushup", 2, 10], ["w-one-arm-db-row", 2, 10], ["w-plank", 2, 20]]),
    d("رجوع ب", [["w-hip-thrust", 2, 12], ["curtsy-lunge", 2, 10], ["w-db-rdl", 2, 10], ["w-dead-bug", 2, 10]]),
  ],
  "w-core-3": [
    d("كور ثبات", [["w-plank", 3, 30], ["w-dead-bug", 3, 10], ["w-pallof-press", 3, 10]]),
    d("كور وجوانب", [["w-supine-heel-tap", 3, 12], ["standing-oblique-crunch", 3, 15], ["bird-dog", 3, 12]]),
    d("كور وأرداف خفيف", [["w-plank", 3, 30], ["w-pallof-press", 3, 12], ["w-dead-bug", 3, 12], ["standing-oblique-crunch", 3, 15]]),
  ],
};

export const WOMEN_PROGRAMS_DEC29 = [
  { id: "w-upper-lower-3", goal: "fitness", name: "علوي وسفلي 3 أيام", level: "متوسط", daysPerWeek: "3 أيام / أسبوع", only: "female",
    dayChips: ["علوي", "سفلي", "جسم كامل"],
    desc: "3 أيام للي عندها 3 أيام بس في الأسبوع وعايزة كل عضلة تتدرب مرتين: يوم علوي ويوم سفلي ويوم جسم كامل. التكرارات 8 لـ12 على الحركات المركبة و15 على العزل، ومجموعات قريبة من التعب مع ترك تكرار أو اتنين. استراحة 2 لـ3 دقايق على الحركات التقيلة. لما توصلي أعلى رقم في التكرارات في كل المجموعات زوّدي الوزن 2 لـ10%. حرق الدهون بيحصل في الجسم كله مش في مكان واحد." },
  { id: "w-gym-2", goal: "fitness", name: "جيم يومين في الأسبوع", level: "مبتدئ", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["جيم أ", "جيم ب"],
    desc: "لو مش فاضية غير يومين ومش عايزة تمرني في البيت: جسم كامل على أجهزة الجيم والدمبل مرتين في الأسبوع. كل يوم فيه حركة دفع وحركة سحب وحركة أرجل وكور، وكل عضلة بتشتغل مرتين في الأسبوع. ابدئي بأوزان تخليكي تعملي التكرارات بتحكم، واسألي مدربة تظبطلك الأجهزة أول مرة. يومين في الأسبوع كفاية للبداية لما كل يوم ياخد الجسم كله." },
  { id: "w-return-2", goal: "fitness", name: "الرجوع بعد انقطاع", level: "مبتدئ", daysPerWeek: "يومين / أسبوع", only: "female",
    dayChips: ["رجوع أ", "رجوع ب"],
    desc: "برنامج رجوع بعد فترة انقطاع: يومين في الأسبوع، مجموعتين لكل حركة، وتكرارات 10 لـ12، من غير أي وزن تقيل. الفكرة إنك تبدأ بحجم أقل من اللي كنتي عليه وتزيد بعد أسبوعين، لأن الجسم بيرجع أسرع من الأول لكن الأوتار والمفاصل بتحتاج وقت. اقعدي عليه أسبوعين لثلاثة، وبعدها انتقلي لبرنامج كامل. لو رجع الألم اللي وقّفك، استشيري دكتورة قبل ما تكملي." },
  { id: "w-core-3", goal: "fitness", name: "بطن وكور 3 أيام", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع", only: "female",
    dayChips: ["كور ثبات", "كور وجوانب", "كور وأرداف خفيف"],
    desc: "3 أيام كور قصيرة (9 لـ12 مجموعة في اليوم) تتضاف جنب برنامجك الأساسي، مش بدله. بتبني ثبات الجذع والتحكم في الحوض. مهم: تمرين البطن بيقوّي العضلة لكنه مش بيحرق دهون البطن بالتحديد — دراسة 6 أسابيع تمارين بطن ما نقصتش دهون البطن (Vispute 2011). الدهون بتنزل بعجز السعرات من الجسم كله." },
];

export const WOMEN_PROGRAMS_DEC29_EN = {
  "w-upper-lower-3": { name: "Upper / Lower, 3 Days", level: "Intermediate", daysPerWeek: "3 days / week", dayChips: ["Upper", "Lower", "Full body"],
    desc: "Three days for when you only have three: an upper day, a lower day and a full-body day, so every muscle is trained twice. Reps of 8 to 12 on the compound lifts and 15 on isolation, with sets stopped about one or two reps short of failure. Rest 2 to 3 minutes on the heavy lifts. When you reach the top of the rep range on every set, add 2 to 10% load. Fat loss happens across the whole body, not in one spot." },
  "w-gym-2": { name: "Gym, Two Days a Week", level: "Beginner", daysPerWeek: "2 days / week", dayChips: ["Gym A", "Gym B"],
    desc: "If you only have two days and do not want to train at home: full body on gym machines and dumbbells twice a week. Each day has a push, a pull, a leg movement and core work, and every muscle is trained twice a week. Start with loads that let you control every rep, and ask a trainer to set up the machines the first time. Two days a week is enough for a start when each day covers the whole body." },
  "w-return-2": { name: "Coming Back After a Break", level: "Beginner", daysPerWeek: "2 days / week", dayChips: ["Back A", "Back B"],
    desc: "A plan for coming back after time off: two days a week, two sets per exercise, 10 to 12 reps, and no heavy loading. The idea is to start below where you were and build after two weeks, because you get your condition back faster than your tendons and joints adapt. Stay on it for two to three weeks, then move to a full program. If the pain that stopped you comes back, see a doctor before continuing." },
  "w-core-3": { name: "Abs & Core, 3 Days", level: "Beginner", daysPerWeek: "3 days / week", dayChips: ["Core stability", "Core & obliques", "Core & light glutes"],
    desc: "Three short core days (9 to 12 sets each) to add next to your main program, not instead of it. They build trunk stability and pelvic control. Important: ab training builds the muscle but does not burn belly fat specifically; six weeks of ab training did not reduce abdominal fat (Vispute 2011). Fat comes off through a calorie deficit, from the whole body." },
};
