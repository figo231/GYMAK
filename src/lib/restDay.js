import { localISO } from "./dateKey";

// The rest-day screen: which muscle groups trained recently, and a short
// mobility routine for a day off.
//
// The 48 to 72 hour window is a practical default, not a rule from a study.
// It is the common coaching window for letting a group recover before training
// it hard again, and the screen says so instead of presenting it as evidence.
export const REST_WINDOW_HOURS = { min: 48, max: 72 };

export const MUSCLE_ORDER = ["chest", "back", "shoulders", "arms", "legs", "core"];

export const MUSCLE_LABEL = {
  chest: { ar: "صدر", en: "Chest" },
  back: { ar: "ظهر", en: "Back" },
  shoulders: { ar: "أكتاف", en: "Shoulders" },
  arms: { ar: "ذراعين", en: "Arms" },
  legs: { ar: "أرجل", en: "Legs" },
  core: { ar: "بطن", en: "Core" },
};

const dayNumber = (iso) => Date.parse(iso + "T00:00:00");

export function daysSince(iso, todayISO = localISO()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(todayISO))) return null;
  const diff = Math.round((dayNumber(todayISO) - dayNumber(iso)) / 86400000);
  return Number.isFinite(diff) && diff >= 0 ? diff : null;
}

// Last date each muscle group was trained, from the exercise log.
// exercises: the library ({id, muscle}); logs: {exerciseId: [{date, ...}]}.
export function lastTrainedByMuscle(exercises, logs, todayISO = localISO()) {
  const muscleOf = new Map((exercises || []).map((e) => [e.id, e.muscle]));
  const out = {};
  for (const group of MUSCLE_ORDER) out[group] = null;
  for (const [exerciseId, rows] of Object.entries(logs || {})) {
    const group = muscleOf.get(exerciseId);
    if (!group || !(group in out) || !Array.isArray(rows)) continue;
    for (const row of rows) {
      const d = row && row.date;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) continue;
      if (d > todayISO) continue;
      if (!out[group] || d > out[group]) out[group] = d;
    }
  }
  return out;
}

// ready: trained long enough ago, or never trained.
// needs_a_day: inside the window.
export function muscleStatus(lastISO, todayISO = localISO()) {
  if (!lastISO) return { state: "untrained", days: null, hours: null };
  const days = daysSince(lastISO, todayISO);
  if (days === null) return { state: "untrained", days: null, hours: null };
  const hours = days * 24;
  return { state: hours < REST_WINDOW_HOURS.min ? "needs_a_day" : "ready", days, hours };
}

// The groups trained most recently, for the one-line summary at the top.
export function recentlyTrained(byMuscle, todayISO = localISO()) {
  return MUSCLE_ORDER
    .map((group) => ({ group, last: byMuscle[group], ...muscleStatus(byMuscle[group], todayISO) }))
    .filter((x) => x.state === "needs_a_day")
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
}

// Eight to ten minutes of easy movement for a day off. General mobility only:
// it is not treatment, and nothing here is a test of how far someone can go.
export const MOBILITY_ROUTINE = [
  {
    id: "cat-cow",
    ar: "قطة وبقرة",
    en: "Cat and cow",
    seconds: 75,
    arHow: "على أربع، ظهرك مستقيم. دوّر ظهرك لفوق ببطء ثم نزّله، مع النفس.",
    enHow: "On all fours with a straight back. Round it slowly, then arch, following your breath.",
  },
  {
    id: "thoracic-rotation",
    ar: "لف الكتف والصدر",
    en: "Open book rotation",
    seconds: 75,
    arHow: "على جنبك والركبتين مثنيين. افتح الكتف اللي فوق ولف صدرك، وارجع.",
    enHow: "On your side with knees bent. Open the top arm and rotate your chest, then come back.",
  },
  {
    id: "hip-flexor",
    ar: "إطالة مقدمة الحوض",
    en: "Hip flexor stretch",
    seconds: 75,
    arHow: "ركعة واحدة للأمام. قدّم حوضك شوية لقدام من غير ما تقوّس ظهرك.",
    enHow: "Half kneeling. Move your hips slightly forward without arching your lower back.",
  },
  {
    id: "hamstring",
    ar: "إطالة الفخذ الخلفي",
    en: "Hamstring stretch",
    seconds: 75,
    arHow: "اقعد ورجل واحدة مفرودة. اتني من الحوض لحد ما تحس بشد خفيف، واثبت.",
    enHow: "Sit with one leg straight. Hinge from the hips until you feel a mild stretch, then hold.",
  },
  {
    id: "shoulder-circles",
    ar: "دوائر الكتف",
    en: "Shoulder circles",
    seconds: 60,
    arHow: "دوائر صغيرة بتكبر بالتدريج، مرة لقدام ومرة لورا.",
    enHow: "Small circles that grow, once forward and once back.",
  },
  {
    id: "ankle-rocks",
    ar: "تحريك الكاحل",
    en: "Ankle rocks",
    seconds: 60,
    arHow: "ركبتك لقدام فوق صوابع رجلك من غير ما الكعب يطلع من الأرض.",
    enHow: "Rock the knee forward over the toes while the heel stays down.",
  },
  {
    id: "breathing",
    ar: "تنفس هادي",
    en: "Easy breathing",
    seconds: 60,
    arHow: "اقعد مرتاح. نفس من الأنف لآخر الشهيق، واطلع من البق ببطء.",
    enHow: "Sit comfortably. Breathe in through the nose, out slowly through the mouth.",
  },
];

export function mobilitySeconds(routine = MOBILITY_ROUTINE) {
  return routine.reduce((n, m) => n + (Number(m.seconds) || 0), 0);
}

export function mobilityMinutes(routine = MOBILITY_ROUTINE) {
  return Math.round(mobilitySeconds(routine) / 60);
}
