// Women's cardio, 2026-12-28: two women-only cardio programs built from the
// shared cardio exercises and the women's own exercises. Nothing new to draw:
// every id here already ships with its frames and guide.
// Sources and reasoning: docs/women-expansion2-dec28-sources.md.
// Intensity words follow the cardio release: moderate = talk but not sing (5-6/10).
const d = (title, rows) => ({ title, exerciseIds: rows.map((r) => r[0]), plan: Object.fromEntries(rows.map(([id, sets, reps]) => [id, { sets, reps }])) });

export const WOMEN_CARDIO_TEMPLATES_DEC28 = {
  "w-cardio-low-impact-3": [
    d("مشي سير 25 دقيقة", [["treadmill-brisk-walk", 1, 1500]]),
    d("عجلة 25 دقيقة", [["upright-stationary-bike", 1, 1500]]),
    d("مشي مائل وشادو بوكس", [["incline-treadmill-walk", 1, 900], ["shadow-boxing", 3, 120]]),
  ],
  "w-cardio-strength-4": [
    d("كارديو متوسط وكور", [["treadmill-brisk-walk", 1, 1800], ["w-plank", 2, 30], ["w-dead-bug", 2, 10]]),
    d("حديد سفلي", [["w-goblet-squat", 3, 10], ["w-hip-thrust", 3, 10], ["w-db-rdl", 3, 10], ["w-standing-calf-raise", 3, 12]]),
    d("كارديو بدون قفز", [["upright-stationary-bike", 1, 1800], ["shadow-boxing", 3, 120]]),
    d("حديد علوي", [["w-incline-pushup", 3, 10], ["w-one-arm-db-row", 3, 10], ["w-shoulder-press", 3, 10], ["w-lateral-raise", 3, 15]]),
  ],
};

export const WOMEN_CARDIO_PROGRAMS_DEC28 = [
  { id: "w-cardio-low-impact-3", goal: "cardio", name: "كارديو بدون قفز للستات", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع", only: "female",
    dayChips: ["مشي سير 25 دقيقة", "عجلة 25 دقيقة", "مشي مائل وشادو بوكس"],
    desc: "3 جلسات كارديو بدون أي قفز: مشي سريع وعجلة ومشي مائل وشادو بوكس. مناسب لو القفز بيتعب ركبك أو بيسرّب بول مع السعال أو القفز (تمارين قاع الحوض بتساعد في ده، ومراجعة كوشران 2018 لقت تحسن واضح في سلس البول). المجهود متوسط: نفس أسرع وتقدري تتكلمي لكن مش تغني. حوالي 55 دقيقة في الأسبوع، وكمّليها بمشي في أيام الراحة لحد 150 دقيقة، وهو الحد اللي منظمة الصحة العالمية بتوصي بيه للبالغين. حرق الدهون بيحصل في الجسم كله مش في مكان واحد." },
  { id: "w-cardio-strength-4", goal: "fitness", name: "كارديو وحديد للستات 4 أيام", level: "مبتدئ", daysPerWeek: "4 أيام / أسبوع", only: "female",
    dayChips: ["كارديو متوسط وكور", "حديد سفلي", "كارديو بدون قفز", "حديد علوي"],
    desc: "أربع أيام بتجمع الاتنين اللي منظمة الصحة العالمية بتوصي بيهم مع بعض: 150 دقيقة كارديو متوسط في الأسبوع، وتمارين مقاومة للجسم كله مرتين أو أكتر. هنا يومين كارديو (نص ساعة مشي ويوم عجلة وشادو بوكس) ويومين حديد، والجلسات دي حوالي 60 دقيقة كارديو، فكمّليها بمشي في أيام الراحة لحد 150. الكارديو والحديد في نفس اليوم مش بيقتلوا النتيجة لو الأكل كفاية: عجز السعرات هو اللي بيحدد نزول الدهون، والحديد بيحافظ على العضل." },
];

export const WOMEN_CARDIO_PROGRAMS_DEC28_EN = {
  "w-cardio-low-impact-3": { name: "No-Jump Cardio for Women", level: "Beginner", daysPerWeek: "3 days / week", dayChips: ["Treadmill walk 25 min", "Bike 25 min", "Incline walk & shadow boxing"],
    desc: "Three cardio sessions with no jumping at all: brisk walking, the bike, an incline walk and shadow boxing. It suits you if jumping bothers your knees or you leak urine when you cough or jump (pelvic floor training helps, and the 2018 Cochrane review found a clear improvement in urinary incontinence). Moderate effort: your breathing is faster and you can talk but not sing. About 55 minutes a week, and add walks on rest days up to 150 minutes, the amount the World Health Organization recommends for adults. Fat loss happens across the whole body, not in one spot." },
  "w-cardio-strength-4": { name: "Cardio and Weights for Women, 4 Days", level: "Beginner", daysPerWeek: "4 days / week", dayChips: ["Moderate cardio & core", "Lower body weights", "No-jump cardio", "Upper body weights"],
    desc: "Four days that combine the two things the World Health Organization recommends together: 150 minutes of moderate cardio a week, and resistance training for the whole body twice or more. Here that is two cardio days (a half hour walk, and a bike plus shadow boxing day) and two weight days. The cardio here is about 60 minutes, so add walks on rest days up to 150. Cardio and weights on the same day do not cancel out when you eat enough: the calorie deficit decides fat loss, and the weights keep your muscle." },
};
