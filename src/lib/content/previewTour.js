// Read-only preview content for people without an account.
// Ids and names are the app's own; a test checks each id still exists in the
// store source so this page cannot drift into showing something made up.
export const PREVIEW_EXERCISES = [
  { id: "bench-press-barbell", ar: "بنش برس بار", en: "Barbell bench press" },
  { id: "squat-barbell", ar: "سكوات بار", en: "Barbell squat" },
  { id: "lat-pulldown", ar: "سحب أمامي", en: "Lat pulldown" },
  { id: "deadlift", ar: "ديدليفت", en: "Deadlift" },
  { id: "shoulder-press-barbell", ar: "ضغط أكتاف بار", en: "Barbell shoulder press" },
  { id: "romanian-deadlift", ar: "رومانيان ديدليفت", en: "Romanian deadlift" },
];

export const PREVIEW_PROGRAMS = [
  { id: "strength-5x5", name: "Strength 5x5", ar: "قوة 5×5", days: "3", lineAr: "3 أيام في الأسبوع، 5 مجموعات × 5 تكرارات على الحركات الأساسية.", lineEn: "3 days a week, 5 sets of 5 on the main lifts." },
  { id: "push-pull-legs", name: "Push Pull Legs", ar: "دفع وسحب وأرجل", days: "5-6", lineAr: "تقسيم دفع/سحب/أرجل، 5 لـ 6 أيام.", lineEn: "Push, pull, legs split, 5 to 6 days." },
  { id: "upper-lower", name: "Upper Lower", ar: "علوي وسفلي", days: "4", lineAr: "علوي وسفلي، 4 أيام.", lineEn: "Upper and lower body, 4 days." },
];

export const PREVIEW_NOTE_AR = "دي نظرة للقراءة بس، من غير حساب. مفيش بيانات بتتحفظ ومفيش حاجة بتتسجل.";
export const PREVIEW_NOTE_EN = "A read-only look, no account. Nothing is saved and nothing is logged.";
