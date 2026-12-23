import {validSavedState} from "../savedStateShape";
import {GOAL_MODES,kcalPerKg,applyCalorieFloor} from "../goalModes";
import {guidedTargetFor,getActiveOwner} from "../guidedTarget";
import {exerciseLogId,exerciseLogKey,validLogId} from "../sync/exerciseLogIdentity";
import {LIMITS} from "../sync/validate";
import {createWorkoutSession,nextWorkoutSet,finishWorkoutSession,selectWorkoutExercise as selectWorkoutExerciseModel,swapWorkoutExercise as swapWorkoutExerciseModel,maxRepsFor} from "../workoutSession";
import { GYM_EXPANSION_MORE } from "../content/gymExpansionMore";
import {GYM_EXPANSION} from "../content/gymExpansion";
/* =========================================================
   GYMAK — طبقة البيانات (Store)
   كل حاجة بتتخزن في localStorage تحت بادئة gymak_
   (المفتاح الداخلي فضل زي ما هو لتوافق بيانات المستخدمين الحاليين)
   ========================================================= */
import { personalRecords } from "../strength";
import { normalizeReminders } from "../push/reminders";
import { EXTRA_EXERCISES } from "./extraExercises";
import { EGYPT_FOODS } from "./egyptFoods";
import { mergeExercises, activeRemoteFoods, remoteContentStamp } from "../content/remoteContent";
import { adaptDay, normalizeEquipment } from "../equipment";
import { isEn } from "../i18n/lang";
import { normalizeExercise } from "../exerciseMeta";
import { localISO, shiftISO, windowStart } from "../dateKey";
import { activeDeload, deloadExercises, deloadVolume, newDeload } from "../deload";
import { celebrate, momentsFor } from "../celebrate";
import { foodStreak, foodWeek, isAdherentDay } from "../stats/foodStreak";
import { challenge30Complete } from "../challenge30";
import { deleteExerciseMedia } from "../exerciseMedia";
import { WOMEN_EXERCISES, WOMEN_TEMPLATES, WOMEN_PROGRAMS } from "../content/womenContent";
import { CARDIO_EXERCISES_44, CARDIO_TEMPLATES_44, CARDIO_PROGRAMS_44 } from "../content/cardioContent44";
/* Ported verbatim from the original app-data.js — same localStorage key,
   same shape, same business logic. Only the module wrapper changed
   (IIFE -> ES module) so existing users' data loads unchanged. */
const KEY = "gymak_state_v1";
// Owner view: the owner account sees gender-tagged built-ins regardless of its
// own gender. The flag is set from the server-side admin check (isOwnerAdmin)
// after sign-in; it is only a display switch and never touches stored data.
let ownerView = false;

  function todayISO() {
    return localISO(); // YYYY-MM-DD, local calendar day
  }

  // Strictly increasing so same-millisecond logs keep their order.
  let lastStamp = 0;
  function nextLogStamp() { lastStamp = Math.max(Date.now(), lastStamp + 1); return lastStamp; }

  function daysBetween(a, b) {
    const d1 = new Date(a + "T00:00:00");
    const d2 = new Date(b + "T00:00:00");
    return Math.round((d2 - d1) / 86400000);
  }

  function defaultState() {
    return {
      profile: { name: "", username: "", bio: "", avatar: null, cover: null, coverGradient: "g1", level: 1, xp: 0, xpNext: 500, heightCm: null, gender: null, memberSince: todayISO() },
      weightLogs: [], // {date, weight, bodyFat}
      goalWeight: null,
      exerciseLogs: {}, // exerciseId: [{date, weight, sets, reps}]
      workoutDays: [],
      bestStreak: 0,
      exercises: SEED_EXERCISES.slice(),
      // Exercises this user hid from their own library (restorable, never deleted).
      // Same shape as `favorites` and synced on the same row.
      hiddenExercises: { ids: [], updatedMs: 0 },
      prHistory: [], // {exerciseId, exerciseName, weight, prevWeight, date}
      activeProgramId: null,
      cheatDays: [], // ISO dates: free days that don't break the streak
      savedMeals: [], // {id, name, items:[{name,grams,kcal,protein,carbs,fat}]}
      customPrograms: [], // {id, name, days:[{title, exerciseIds, plan:{exerciseId:{sets,reps}}}]}
      foodLog: [], // {date, items:[{name,grams,kcal,protein,carbs,fat}], totalKcal, totalProtein, totalCarbs, totalFat}
      settings: { unit: "kg", notificationsMaster:true, notifEnabled: true, notifTime: "19:00", lang: "ar", weeklyReportOn: true, inactivityOn: true, equipment: null },
      // Local deletions not yet confirmed on the server (see Store.deleteXxx and sync/domains.js).
      // Stops a pull from resurrecting a row the user deleted while offline.
      pendingDeletes: { weight: [], food: [], exerciseLogs: [], prs: [] },
    };
  }

  const KG_PER_LB = 0.45359237;
  // A user-built program reads like a built-in one in the list, so the rest of
  // the screen (apply, days, workout player) needs no special case.
  function customProgramRecord(p) {
    const days = Array.isArray(p.days) ? p.days : [];
    return {
      id: p.id,
      name: p.name,
      goal: "fitness",
      level: "",
      daysPerWeek: `${days.length} ${days.length === 1 ? "يوم" : "أيام"} / أسبوع`,
      dayChips: days.map((d) => d.title),
      desc: "",
      only: "both",
      custom: true,
    };
  }


  // ===== Ready-made program day templates =====
  // Maps each program to its actual training days, each day referencing real
  // exercise ids from SEED_EXERCISES — this is what lets "تطبيق البرنامج"
  // generate a real, ready-to-train schedule instead of just category labels.
  const PROGRAM_TEMPLATES = {
    "strength-5x5": [
      { title: "قوة A", exerciseIds: ["squat-barbell", "bench-press-barbell", "barbell-row"], plan: { "squat-barbell": { sets: 5, reps: 5 }, "bench-press-barbell": { sets: 5, reps: 5 }, "barbell-row": { sets: 5, reps: 5 } } },
      { title: "قوة B", exerciseIds: ["squat-barbell", "shoulder-press-barbell", "deadlift", "chin-up"], plan: { "squat-barbell": { sets: 5, reps: 5 }, "shoulder-press-barbell": { sets: 5, reps: 5 }, "deadlift": { sets: 1, reps: 5 }, "chin-up": { sets: 3, reps: 6 } } },
      { title: "قوة C", exerciseIds: ["squat-barbell", "bench-press-barbell", "barbell-row"], plan: { "squat-barbell": { sets: 5, reps: 5 }, "bench-press-barbell": { sets: 5, reps: 5 }, "barbell-row": { sets: 5, reps: 5 } } },
    ],
    "fat-loss": [
      { title: "جسم كامل 1", exerciseIds: ["goblet-squat", "pushup", "one-arm-dumbbell-row", "dumbbell-shoulder-press"] },
      { title: "جسم كامل 2", exerciseIds: ["leg-press", "dumbbell-bench-press", "lat-pulldown", "hanging-leg-raise"] },
      { title: "جسم كامل 3", exerciseIds: ["romanian-deadlift", "shoulder-press-barbell", "seated-cable-row", "cable-crunch"] },
      { title: "جسم كامل 4", exerciseIds: ["dumbbell-lunges", "pushup", "seated-cable-row", "lying-leg-curl", "face-pull"] },
    ],
    "arnold-split": [
      { title: "صدر وظهر", exerciseIds: ["bench-press-barbell", "lat-pulldown", "incline-dumbbell-press", "barbell-row", "cable-crossover", "seated-cable-row"] },
      { title: "أكتاف وذراعين", exerciseIds: ["shoulder-press-barbell", "lateral-raise", "rear-delt-fly", "barbell-curl", "skullcrusher", "overhead-rope-extension"] },
      { title: "أرجل", exerciseIds: ["squat-barbell", "leg-press", "leg-extension", "lying-leg-curl", "calf-raise"] },
      { title: "صدر وظهر 2", exerciseIds: ["deadlift", "incline-barbell-press", "pullup", "decline-bench-press", "t-bar-row", "machine-chest-fly"] },
      { title: "أكتاف وذراعين 2", exerciseIds: ["arnold-press", "cable-lateral-raise", "face-pull", "incline-db-curl", "hammer-curl", "dips"] },
      { title: "أرجل 2", exerciseIds: ["hack-squat", "romanian-deadlift", "seated-leg-curl", "hip-thrust", "seated-calf-raise"] },
    ],
    "push-pull-legs": [
      { title: "دفع (صدر/أكتاف/ترايسبس)", exerciseIds: ["bench-press-barbell", "incline-dumbbell-press", "shoulder-press-barbell", "lateral-raise", "tricep-pushdown", "dumbbell-triceps-extension"] },
      { title: "سحب (ظهر/بايسبس)", exerciseIds: ["deadlift", "lat-pulldown", "barbell-row", "face-pull", "barbell-curl", "hammer-curl"] },
      { title: "أرجل", exerciseIds: ["squat-barbell", "leg-press", "romanian-deadlift", "seated-leg-curl", "calf-raise"] },
      { title: "دفع 2 (صدر/أكتاف/ترايسبس)", exerciseIds: ["incline-barbell-press", "dumbbell-shoulder-press", "dips", "cable-crossover", "cable-lateral-raise", "overhead-rope-extension"] },
      { title: "سحب 2 (ظهر/بايسبس)", exerciseIds: ["chin-up", "t-bar-row", "seated-cable-row", "rear-delt-fly", "incline-db-curl", "preacher-curl"] },
      { title: "أرجل 2", exerciseIds: ["hack-squat", "walking-lunge", "hip-thrust", "lying-leg-curl", "seated-calf-raise"] },
    ],
    "upper-lower": [
      { title: "علوي 1", exerciseIds: ["bench-press-barbell", "barbell-row", "shoulder-press-barbell", "face-pull", "barbell-curl", "overhead-rope-extension"] },
      { title: "سفلي 1", exerciseIds: ["squat-barbell", "romanian-deadlift", "leg-press", "hip-thrust", "calf-raise"] },
      { title: "علوي 2", exerciseIds: ["incline-dumbbell-press", "lat-pulldown", "cable-crossover", "seated-cable-row", "lateral-raise", "incline-db-curl"] },
      { title: "سفلي 2", exerciseIds: ["hack-squat", "stiff-leg-deadlift", "walking-lunge", "seated-leg-curl", "standing-barbell-calf", "plank"] },
    ],
    "anterior-posterior": [
      { title: "Anterior 1 (قوة)", exerciseIds: ["squat-barbell", "bench-press-barbell", "shoulder-press-barbell", "leg-extension", "barbell-curl", "lateral-raise"] },
      { title: "Posterior 1 (قوة)", exerciseIds: ["deadlift", "romanian-deadlift", "barbell-row", "lat-pulldown", "rear-delt-fly", "overhead-rope-extension"] },
      { title: "Anterior 2 (تضخيم)", exerciseIds: ["leg-press", "incline-barbell-press", "dumbbell-shoulder-press", "cable-crossover", "incline-db-curl", "hanging-leg-raise"] },
      { title: "Posterior 2 (تضخيم)", exerciseIds: ["hip-thrust", "seated-leg-curl", "lying-leg-curl", "calf-raise", "pullup", "face-pull"] },
    ],
    "anterior-posterior-6": [
      { title: "Anterior 1 (قوة)", exerciseIds: ["squat-barbell", "bench-press-barbell", "shoulder-press-barbell", "leg-extension", "barbell-curl", "lateral-raise"] },
      { title: "Posterior 1 (قوة)", exerciseIds: ["deadlift", "romanian-deadlift", "barbell-row", "lat-pulldown", "rear-delt-fly", "tricep-pushdown"] },
      { title: "Anterior 2 (تضخيم)", exerciseIds: ["leg-press", "incline-barbell-press", "dumbbell-shoulder-press", "cable-crossover", "incline-db-curl", "hanging-leg-raise"] },
      { title: "Posterior 2 (تضخيم)", exerciseIds: ["hip-thrust", "lying-leg-curl", "seated-calf-raise", "t-bar-row", "pullup", "face-pull"] },
      { title: "Anterior 3 (أجهزة وكابل)", exerciseIds: ["hack-squat", "machine-chest-press", "machine-shoulder-press", "incline-cable-fly", "preacher-curl", "cable-lateral-raise"] },
      { title: "Posterior 3 (أجهزة وكابل)", exerciseIds: ["seated-leg-curl", "calf-raise", "seated-cable-row", "close-grip-pulldown", "reverse-machine-fly", "overhead-rope-extension"] },
    ],
    "glutes-tone": [
      { title: "أرداف وأرجل", exerciseIds: ["hip-thrust", "goblet-squat", "romanian-deadlift", "dumbbell-lunges", "glute-bridge"] },
      { title: "علوي وكور", exerciseIds: ["lat-pulldown", "dumbbell-shoulder-press", "seated-cable-row", "lateral-raise", "machine-chest-press"] },
      { title: "أرداف وسمانة", exerciseIds: ["leg-press", "hip-thrust", "lying-leg-curl", "calf-raise", "crunch"] },
    ],
    ...WOMEN_TEMPLATES,
    ...CARDIO_TEMPLATES_44,
    "full-body": [
      { title: "جسم كامل A", exerciseIds: ["goblet-squat", "dumbbell-bench-press", "lat-pulldown", "calf-raise", "plank"] },
      { title: "جسم كامل B", exerciseIds: ["leg-press", "shoulder-press-barbell", "barbell-row", "lying-leg-curl", "incline-dumbbell-press"] },
      { title: "جسم كامل C", exerciseIds: ["romanian-deadlift", "pushup", "machine-assisted-pullup", "one-arm-dumbbell-row", "dumbbell-lunges"] },
    ],
  };

  // Sensible size of one session: at most 6 exercises and 22 working sets, and on a
  // day that trains several muscle groups at most 3 exercises (about 10-12 sets) per group (legs count up to 5: quads, hamstrings, glutes and calves are one group in the app).
  // Rationale: weekly sets per muscle matter most (about 10+ per week), and the extra
  // benefit of more sets inside ONE session flattens out, so extra volume is better
  // placed on another day of the week than stacked into one session.
  const PROGRAM_DAY_LIMITS = { maxExercises: 6, maxSets: 22, maxPerMuscleMultiDay: 3, maxLegsExercises: 5 };
  // Same cap as favourites: one list per user on one row, small enough to sync.
  const HIDDEN_LIMIT = 500;

  const PROGRAMS = [
    ...WOMEN_PROGRAMS,
    ...CARDIO_PROGRAMS_44,
    {
      id: "arnold-split", goal: "bulk", name: "Arnold Split", level: "متقدم", daysPerWeek: "6 أيام / أسبوع",
      dayChips: ["صدر وظهر", "أكتاف وذراعين", "أرجل", "×2 تكرار"],
      desc: "برنامج آرنولد شوارزنيغر الكلاسيكي، يركّز على تدريب كل عضلة مرتين أسبوعيًا بحجم تدريبي عالي. مناسب لمن عنده خبرة سابقة وقادر على التمرين 6 أيام. قاعدة الزيادة: لما توصل لأعلى عدد تكرارات في المدى وفاضل عندك 1 إلى 3 تكرارات احتياطي، زوّد الوزن من 2 لـ10%.",
    },
    {
      id: "push-pull-legs", goal: "bulk", name: "Push Pull Legs", level: "متوسط", daysPerWeek: "5-6 أيام / أسبوع",
      dayChips: ["دفع (صدر/أكتاف/ترايسبس)", "سحب (ظهر/بايسبس)", "أرجل"],
      desc: "تقسيم شائع وفعّال بيقسم التمارين حسب حركة العضلة (دفع/سحب/أرجل) بدل العضلة نفسها، وده بيدي راحة أفضل وتكرار مناسب. قاعدة الزيادة: لما توصل لأعلى عدد تكرارات في المدى وفاضل عندك 1 إلى 3 تكرارات احتياطي، زوّد الوزن من 2 لـ10%.",
    },
    {
      id: "upper-lower", goal: "strength", name: "Upper Lower", level: "متوسط", daysPerWeek: "4 أيام / أسبوع",
      dayChips: ["علوي 1", "سفلي 1", "علوي 2", "سفلي 2"],
      desc: "تقسيم بسيط يناسب اللي وقته محدود — 4 أيام بس في الأسبوع، وبيدي توازن كويس بين الجزء العلوي والسفلي مع راحة كافية. قاعدة الزيادة: لما توصل لأعلى عدد تكرارات في المدى وفاضل عندك 1 إلى 3 تكرارات احتياطي، زوّد الوزن من 2 لـ10%.",
    },
    {
      id: "anterior-posterior", goal: "bulk", name: "Anterior / Posterior", level: "متوسط", daysPerWeek: "4 أيام / أسبوع",
      dayChips: ["Anterior 1 (قوة)", "Posterior 1 (قوة)", "Anterior 2 (تضخيم)", "Posterior 2 (تضخيم)"],
      desc: "تقسيم Anterior / Posterior: يوم للجسم من قدام (كواد، صدر، أكتاف أمامية، بايسبس، بطن) ويوم للجسم من ورا (هامسترينج، أرداف، ظهر، أكتاف خلفية، ترايسبس، سمانة). كل عضلة بتتدرب مرتين في الأسبوع: مرة بأوزان تقيلة ومرة بتكرارات أعلى.",
    },
    {
      id: "anterior-posterior-6", goal: "bulk", name: "Anterior / Posterior 6", level: "متقدم", daysPerWeek: "6 أيام / أسبوع",
      dayChips: ["Anterior 1 (قوة)", "Posterior 1 (قوة)", "Anterior 2 (تضخيم)", "Posterior 2 (تضخيم)", "Anterior 3 (أجهزة وكابل)", "Posterior 3 (أجهزة وكابل)"],
      desc: "نفس تقسيم Anterior / Posterior بس 6 أيام: كل عضلة بتتدرب 3 مرات في الأسبوع، مرة قوة ومرة تضخيم ومرة بأجهزة وكابل بحجم أخف على المفاصل. مناسب لمتدرب خبرة بيقدر يلتزم 6 أيام.",
    },
    {
      id: "glutes-tone", only: "female", goal: "fitness", name: "أرداف وتشكيل", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع",
      dayChips: ["أرداف وأرجل", "علوي وكور", "أرداف وسمانة"],
      desc: "برنامج بيركز على الأرداف والأرجل مع يوم علوي وكور لتشكيل متوازن. مناسب للبنات وأي حد هدفه تشكيل الجزء السفلي.",
    },
    {
      id: "full-body", goal: "fitness", name: "Full Body", level: "مبتدئ", daysPerWeek: "3 أيام / أسبوع",
      dayChips: ["جسم كامل A", "جسم كامل B", "جسم كامل C"],
      desc: "أفضل اختيار لو بتبدأ لأول مرة أو وقتك محدود جدًا. كل جلسة بتشغّل الجسم كله بحركات أساسية مركّبة. قاعدة الزيادة: لما توصل لأعلى عدد تكرارات في المدى وفاضل عندك 1 إلى 3 تكرارات احتياطي، زوّد الوزن من 2 لـ10%.",
    },
    {
      id: "strength-5x5", goal: "strength", name: "Strength 5x5", level: "متوسط", daysPerWeek: "3 أيام / أسبوع",
      dayChips: ["قوة A", "قوة B", "قوة C"],
      desc: "برنامج قوة بسيط: حركات تقيلة أساسية (سكوات، بنش، ديدلفت) وزيادة الوزن شوية كل جلسة (لو فشلت تكمل التكرارات 3 جلسات ورا بعض، نزّل الوزن 10% وكمّل). ارتاح 3 دقايق على الأقل بين مجموعات السكوات والبنش والديدلفت. مناسب لو هدفك تزود قوتك بسرعة.",
    },
    {
      id: "fat-loss", goal: "cut", name: "تنشيف وحرق دهون", level: "مبتدئ", daysPerWeek: "4 أيام / أسبوع",
      dayChips: ["جسم كامل 1", "جسم كامل 2", "جسم كامل 3", "جسم كامل 4"],
      desc: "تمارين مركبة للجسم كله 4 أيام بتحافظ على عضلاتك وإنت في عجز سعرات. تمارين البطن مش بتحرق دهون البطن بالذات، فالكور هنا تمرينين بس في الأسبوع. اتبعه مع عجز بسيط في السعرات ومشي يومي عشان النتيجة تبان. قاعدة الزيادة: لما توصل لأعلى عدد تكرارات في المدى وفاضل عندك 1 إلى 3 تكرارات احتياطي، زوّد الوزن من 2 لـ10%.",
    },
  ];

  // ===== Food database (approximate values per 100g, unless pieceWeight given) =====
  // kcal/protein/carbs/fat per 100g. pieceWeight (grams) used when someone counts by حبة/رغيف/etc.
  // Provenance: per-100 g values are USDA FoodData Central style reference values (checked: Atwater 4/4/9 consistency on all entries,
  // 0 outliers). Egyptian composite dishes (kushari, ful, taameya...) are estimates that vary by recipe. Values are not medical data.
  const FOOD_DB = [
    ...EGYPT_FOODS,
    { names: ["فراخ مشوية", "صدور فراخ", "صدر فراخ", "فراخ مسلوقة", "chicken grilled", "chicken", "دجاج مشوي", "دجاج", "فراخ"], per100: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 }, en: "Grilled chicken" },
    { names: ["فراخ مقلية", "فراخ بانيه"], per100: { kcal: 260, protein: 22, carbs: 12, fat: 15 }, en: "Fried chicken" },
    { names: ["لحمة مفرومة", "كفتة", "لحمة"], pieceWeight: 100, per100: { kcal: 250, protein: 26, carbs: 0, fat: 17 }, en: "Ground beef" },
    { names: ["كباب", "كباب حلة"], per100: { kcal: 230, protein: 25, carbs: 1, fat: 14 }, en: "Kebab" },
    { names: ["سمك بلطي", "سمك مشوي", "سمك", "بوري"], per100: { kcal: 128, protein: 26, carbs: 0, fat: 3 }, en: "Tilapia" },
    { names: ["تونة", "تونة معلبة"], per100: { kcal: 130, protein: 26, carbs: 0, fat: 3 }, en: "Tuna" },
    { names: ["كبدة"], pieceWeight: 100, per100: { kcal: 175, protein: 26, carbs: 4, fat: 6 }, en: "Liver" },
    { names: ["سجق"], per100: { kcal: 300, protein: 15, carbs: 3, fat: 25 }, en: "Sausage" },
    // Iron/calcium-rich foods. Per 100 g, USDA FoodData Central (SR Legacy) values.
    { names: ["سبانخ", "سبانخ مطبوخة", "سبانخ مسلوقة"], per100: { kcal: 23, protein: 3, carbs: 3.8, fat: 0.3 }, en: "Spinach, cooked" },
    { names: ["بروكلي", "بروكلي مسلوق"], per100: { kcal: 35, protein: 2.4, carbs: 7.2, fat: 0.4 }, en: "Broccoli, cooked" },
    { names: ["جرجير"], per100: { kcal: 25, protein: 2.6, carbs: 3.7, fat: 0.7 }, en: "Arugula (rocket), raw" },
    { names: ["سمسم"], per100: { kcal: 573, protein: 17.7, carbs: 23.5, fat: 49.7 }, en: "Sesame seeds" },
    { names: ["كينوا", "كينوا مطبوخة"], per100: { kcal: 120, protein: 4.4, carbs: 21.3, fat: 1.9 }, en: "Quinoa, cooked" },
    { names: ["بسطرمة"], pieceWeight: 20, per100: { kcal: 190, protein: 30, carbs: 2, fat: 7 }, en: "Pastrami" },
    { names: ["بيضة مسلوقة", "بيضة", "بيض", "بيضة مقلية"], pieceWeight: 50, per100: { kcal: 155, protein: 13, carbs: 1.1, fat: 11 }, en: "Boiled egg" },
    { names: ["زبادي", "زبادي كامل الدسم"], per100: { kcal: 61, protein: 3.5, carbs: 4.7, fat: 3.3 }, en: "Yogurt" },
    { names: ["لبن", "لبن كامل الدسم", "حليب"], per100: { kcal: 61, protein: 3.2, carbs: 4.8, fat: 3.3 }, en: "Milk" },
    { names: ["جبنة قريش"], per100: { kcal: 98, protein: 11, carbs: 3.4, fat: 4.3 }, en: "Qareesh cheese" },
    { names: ["جبنة بيضاء", "جبنة فيتا"], per100: { kcal: 264, protein: 14, carbs: 4, fat: 21 }, en: "White cheese" },
    { names: ["جبنة رومي"], per100: { kcal: 380, protein: 25, carbs: 2, fat: 30 }, en: "Roumy cheese" },
    { names: ["فول مدمس", "فول"], per100: { kcal: 110, protein: 7.6, carbs: 18, fat: 0.6 }, en: "Fava beans" },
    { names: ["طعمية", "فلافل"], pieceWeight: 25, per100: { kcal: 333, protein: 13, carbs: 32, fat: 18 }, en: "Ta'meya (falafel)" },
    { names: ["عدس", "شوربة عدس"], per100: { kcal: 116, protein: 9, carbs: 20, fat: 0.4 }, en: "Lentils" },
    { names: ["كشري"], per100: { kcal: 180, protein: 5, carbs: 30, fat: 5 }, en: "Koshari" },
    { names: ["ملوخية"], per100: { kcal: 65, protein: 4.5, carbs: 8, fat: 1.5 }, en: "Molokhia" },
    { names: ["بامية"], per100: { kcal: 55, protein: 2, carbs: 8, fat: 1.5 }, en: "Okra" },
    { names: ["حمام محشي", "حمام"], per100: { kcal: 210, protein: 20, carbs: 12, fat: 9 }, en: "Stuffed pigeon" },
    { names: ["رز أبيض", "رز", "أرز"], per100: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }, en: "White rice" },
    { names: ["مكرونة", "مكرونة بالبشاميل", "باستا"], per100: { kcal: 158, protein: 5.8, carbs: 31, fat: 1 }, en: "Pasta" },
    { names: ["عيش بلدي", "خبز بلدي"], pieceWeight: 90, per100: { kcal: 265, protein: 9, carbs: 52, fat: 2 }, en: "Baladi bread" },
    { names: ["عيش فينو", "خبز فينو"], pieceWeight: 70, per100: { kcal: 280, protein: 9, carbs: 55, fat: 3 }, en: "Fino bread" },
    { names: ["رغيف عيش", "رغيف", "عيش", "خبز"], pieceWeight: 90, per100: { kcal: 265, protein: 9, carbs: 52, fat: 2 }, en: "Bread loaf" },
    { names: ["خبز توست", "توست"], pieceWeight: 25, per100: { kcal: 270, protein: 9, carbs: 50, fat: 3.5 }, en: "Toast" },
    { names: ["بطاطس مسلوقة", "بطاطس"], per100: { kcal: 87, protein: 2, carbs: 20, fat: 0.1 }, en: "Boiled potatoes" },
    { names: ["بطاطس مقلية", "بطاطا مقلية"], per100: { kcal: 312, protein: 3.4, carbs: 41, fat: 15 }, en: "French fries" },
    { names: ["شيبسي", "شيبس"], per100: { kcal: 536, protein: 6.6, carbs: 53, fat: 34 }, en: "Chips" },
    { names: ["خضار مشكل", "خضار سوتيه"], per100: { kcal: 65, protein: 2.5, carbs: 10, fat: 1.5 }, en: "Mixed vegetables" },
    { names: ["سلطة خضراء", "سلطة"], per100: { kcal: 25, protein: 1.2, carbs: 4, fat: 0.2 }, en: "Green salad" },
    { names: ["موز", "موزة"], pieceWeight: 120, per100: { kcal: 89, protein: 1.1, carbs: 23, fat: 0.3 }, en: "Banana" },
    { names: ["تفاح", "تفاحة"], pieceWeight: 150, per100: { kcal: 52, protein: 0.3, carbs: 14, fat: 0.2 }, en: "Apple" },
    { names: ["برتقال", "برتقالة"], pieceWeight: 130, per100: { kcal: 47, protein: 0.9, carbs: 12, fat: 0.1 }, en: "Orange" },
    { names: ["تمر"], pieceWeight: 8, per100: { kcal: 282, protein: 2.5, carbs: 75, fat: 0.4 }, en: "Dates" },
    { names: ["مانجو", "عصير مانجو"], per100: { kcal: 60, protein: 0.8, carbs: 15, fat: 0.4 }, en: "Mango" },
    { names: ["لوز"], per100: { kcal: 579, protein: 21, carbs: 22, fat: 50 }, en: "Almonds" },
    { names: ["فول سوداني", "سوداني"], per100: { kcal: 567, protein: 26, carbs: 16, fat: 49 }, en: "Peanuts" },
    { names: ["زيت زيتون", "زيت"], per100: { kcal: 884, protein: 0, carbs: 0, fat: 100 }, en: "Olive oil" },
    { names: ["عسل"], pieceWeight: 20, per100: { kcal: 304, protein: 0.3, carbs: 82, fat: 0 }, en: "Honey" },
    { names: ["حلاوة طحينية", "طحينة"], per100: { kcal: 545, protein: 15, carbs: 47, fat: 34 }, en: "Halawa" },
    { names: ["فطير مشلتت", "فطير"], per100: { kcal: 330, protein: 6, carbs: 40, fat: 16 }, en: "Feteer meshaltet" },
    { names: ["كنافة"], per100: { kcal: 350, protein: 5, carbs: 45, fat: 17 }, en: "Kunafa" },
    { names: ["بقلاوة"], per100: { kcal: 430, protein: 6, carbs: 50, fat: 23 }, en: "Baklava" },
    { names: ["آيس كريم", "ايس كريم"], per100: { kcal: 207, protein: 3.5, carbs: 24, fat: 11 }, en: "Ice cream" },
    { names: ["شوكولاتة", "شيكولاتة"], per100: { kcal: 545, protein: 5, carbs: 60, fat: 31 }, en: "Chocolate" },
    { names: ["بيبسي", "كولا", "كوكاكولا", "مياه غازية"], per100: { kcal: 42, protein: 0, carbs: 10.6, fat: 0 }, en: "Soda" },
    { names: ["شاي بسكر", "شاي محلى"], per100: { kcal: 20, protein: 0, carbs: 5, fat: 0 }, en: "Sweet tea" },
    { names: ["قهوة"], per100: { kcal: 5, protein: 0.3, carbs: 0.8, fat: 0 }, en: "Coffee" },
    { names: ["ماء", "مياه"], per100: { kcal: 0, protein: 0, carbs: 0, fat: 0 }, en: "Water" },

    // ===== لحوم وبروتينات إضافية =====
    { names: ["لحمة ضاني", "ضاني"], per100: { kcal: 294, protein: 25, carbs: 0, fat: 21 }, en: "Lamb" },
    { names: ["لحمة بقري مشوية", "استيك"], per100: { kcal: 271, protein: 26, carbs: 0, fat: 18 }, en: "Grilled beef" },
    { names: ["فراخ بانيه", "بانيه"], per100: { kcal: 290, protein: 20, carbs: 18, fat: 16 }, en: "Chicken pane" },
    { names: ["شاورما فراخ", "شاورما", "ساندوتش شاورما", "ساندوتش شاورما فراخ"], pieceWeight: 200, per100: { kcal: 220, protein: 18, carbs: 8, fat: 13 }, en: "Chicken shawarma" },
    { names: ["برجر لحمة", "برجر"], per100: { kcal: 250, protein: 17, carbs: 20, fat: 12 }, en: "Beef burger" },
    { names: ["هوت دوج"], per100: { kcal: 290, protein: 10, carbs: 22, fat: 18 }, en: "Hot dog" },
    { names: ["جمبري", "روبيان"], per100: { kcal: 99, protein: 24, carbs: 0.2, fat: 0.3 }, en: "Shrimp" },
    { names: ["سلمون"], per100: { kcal: 208, protein: 20, carbs: 0, fat: 13 }, en: "Salmon" },
    { names: ["بط", "بطة"], per100: { kcal: 337, protein: 19, carbs: 0, fat: 28 }, en: "Duck" },
    { names: ["حبش", "ديك رومي"], per100: { kcal: 135, protein: 30, carbs: 0, fat: 1 }, en: "Turkey" },
    { names: ["مسقعة"], per100: { kcal: 145, protein: 4, carbs: 12, fat: 9 }, en: "Moussaka" },
    { names: ["محشي كرنب", "محشي ورق عنب", "محشي"], per100: { kcal: 150, protein: 3, carbs: 22, fat: 6 }, en: "Stuffed cabbage" },
    { names: ["فتة"], per100: { kcal: 220, protein: 12, carbs: 20, fat: 10 }, en: "Fattah" },

    // ===== ألبان ومشتقاتها =====
    { names: ["حليب قليل الدسم", "لبن خالي الدسم"], per100: { kcal: 42, protein: 3.4, carbs: 5, fat: 0.1 }, en: "Low-fat milk" },
    { names: ["جبنة موتزاريلا", "موتزاريلا"], per100: { kcal: 280, protein: 22, carbs: 2, fat: 22 }, en: "Mozzarella" },
    { names: ["جبنة شيدر", "شيدر"], per100: { kcal: 402, protein: 25, carbs: 1.3, fat: 33 }, en: "Cheddar" },
    { names: ["زبادي يوناني", "يوناني"], per100: { kcal: 97, protein: 10, carbs: 4, fat: 5 }, en: "Greek yogurt" },
    { names: ["زبدة"], per100: { kcal: 717, protein: 0.9, carbs: 0.1, fat: 81 }, en: "Butter" },
    { names: ["قشطة", "كريمة"], per100: { kcal: 340, protein: 2.8, carbs: 2.9, fat: 36 }, en: "Cream" },
    { names: ["آيس كريم فانيليا"], per100: { kcal: 207, protein: 3.5, carbs: 24, fat: 11 }, en: "Vanilla ice cream" },
    { names: ["رايب", "لبن رايب"], per100: { kcal: 65, protein: 3.4, carbs: 4.5, fat: 3.5 }, en: "Rayeb milk" },

    // ===== حبوب ونشويات إضافية =====
    { names: ["شوفان"], per100: { kcal: 389, protein: 17, carbs: 66, fat: 7 }, en: "Oats" },
    { names: ["كورن فليكس"], per100: { kcal: 357, protein: 7.5, carbs: 84, fat: 0.9 }, en: "Corn flakes" },
    { names: ["فريكة"], per100: { kcal: 340, protein: 12, carbs: 70, fat: 2.5 }, en: "Freekeh" },
    { names: ["برغل"], per100: { kcal: 342, protein: 12, carbs: 76, fat: 1.3 }, en: "Bulgur" },
    { names: ["حمص", "حمص بالطحينة"], per100: { kcal: 164, protein: 8, carbs: 27, fat: 2.6 }, en: "Hummus" },
    { names: ["فاصوليا بيضاء", "فاصوليا"], per100: { kcal: 127, protein: 8.7, carbs: 23, fat: 0.5 }, en: "White beans" },
    { names: ["بيتزا"], per100: { kcal: 266, protein: 11, carbs: 33, fat: 10 }, en: "Pizza" },
    { names: ["ساندوتش جبنة", "ساندوتش"], per100: { kcal: 250, protein: 10, carbs: 30, fat: 10 }, en: "Cheese sandwich" },
    { names: ["كرواسون"], per100: { kcal: 406, protein: 8, carbs: 46, fat: 21 }, en: "Croissant" },
    { names: ["دونات"], per100: { kcal: 452, protein: 5, carbs: 51, fat: 25 }, en: "Donuts" },
    { names: ["بسكويت"], per100: { kcal: 435, protein: 6, carbs: 68, fat: 16 }, en: "Biscuits" },

    // ===== خضار وفاكهة إضافية =====
    { names: ["طماطم", "طماطم مقطعة"], per100: { kcal: 18, protein: 0.9, carbs: 3.9, fat: 0.2 }, en: "Tomatoes" },
    { names: ["خيار", "خيارة"], pieceWeight: 100, per100: { kcal: 15, protein: 0.7, carbs: 3.6, fat: 0.1 }, en: "Cucumber" },
    { names: ["جزر", "جزرة"], pieceWeight: 60, per100: { kcal: 41, protein: 0.9, carbs: 10, fat: 0.2 }, en: "Carrots" },
    { names: ["فلفل ألوان", "فلفل"], per100: { kcal: 31, protein: 1, carbs: 6, fat: 0.3 }, en: "Bell peppers" },
    { names: ["كوسة"], per100: { kcal: 17, protein: 1.2, carbs: 3.1, fat: 0.3 }, en: "Zucchini" },
    { names: ["باذنجان"], per100: { kcal: 25, protein: 1, carbs: 6, fat: 0.2 }, en: "Eggplant" },
    { names: ["جوافة"], pieceWeight: 100, per100: { kcal: 68, protein: 2.6, carbs: 14, fat: 1 }, en: "Guava" },
    { names: ["بطيخ"], per100: { kcal: 30, protein: 0.6, carbs: 8, fat: 0.2 }, en: "Watermelon" },
    { names: ["شمام"], per100: { kcal: 34, protein: 0.8, carbs: 8, fat: 0.2 }, en: "Melon" },
    { names: ["عنب"], per100: { kcal: 69, protein: 0.7, carbs: 18, fat: 0.2 }, en: "Grapes" },
    { names: ["فراولة"], per100: { kcal: 32, protein: 0.7, carbs: 7.7, fat: 0.3 }, en: "Strawberries" },
    { names: ["مانجا", "مانجو حبة"], pieceWeight: 200, per100: { kcal: 60, protein: 0.8, carbs: 15, fat: 0.4 }, en: "Mango (whole)" },
    { names: ["أفوكادو", "افوكادو"], pieceWeight: 150, per100: { kcal: 160, protein: 2, carbs: 8.5, fat: 15 }, en: "Avocado" },
    { names: ["كيوي"], pieceWeight: 75, per100: { kcal: 61, protein: 1.1, carbs: 15, fat: 0.5 }, en: "Kiwi" },
    { names: ["أناناس", "اناناس"], per100: { kcal: 50, protein: 0.5, carbs: 13, fat: 0.1 }, en: "Pineapple" },

    // ===== مكسرات وزيوت إضافية =====
    { names: ["جوز", "عين جمل"], per100: { kcal: 654, protein: 15, carbs: 14, fat: 65 }, en: "Walnuts" },
    { names: ["كاجو"], per100: { kcal: 553, protein: 18, carbs: 30, fat: 44 }, en: "Cashews" },
    { names: ["بندق"], per100: { kcal: 628, protein: 15, carbs: 17, fat: 61 }, en: "Hazelnuts" },
    { names: ["فستق"], per100: { kcal: 560, protein: 20, carbs: 28, fat: 45 }, en: "Pistachios" },
    { names: ["زبدة فول سوداني"], per100: { kcal: 588, protein: 25, carbs: 20, fat: 50 }, en: "Peanut butter" },

    // ===== مشروبات ومكملات =====
    { names: ["عصير برتقال طبيعي", "عصير برتقال"], per100: { kcal: 45, protein: 0.7, carbs: 10.4, fat: 0.2 }, en: "Fresh orange juice" },
    { names: ["عصير قصب"], per100: { kcal: 60, protein: 0.2, carbs: 15, fat: 0 }, en: "Sugarcane juice" },
    { names: ["حليب صويا", "لبن صويا"], per100: { kcal: 33, protein: 3.3, carbs: 1.8, fat: 1.8 }, en: "Soy milk" },
    { names: ["بروتين شيك", "بروتين واي", "واي بروتين"], per100: { kcal: 400, protein: 80, carbs: 8, fat: 5 }, en: "Protein shake" },
    { names: ["جينر", "مشروب طاقة"], per100: { kcal: 45, protein: 0, carbs: 11, fat: 0 }, en: "Energy drink" },
    { names: ["نسكافيه", "قهوة بالحليب"], per100: { kcal: 40, protein: 1.5, carbs: 5, fat: 1.5 }, en: "Nescafe" },

    // ===== حلويات ووجبات خفيفة إضافية =====
    { names: ["رز باللبن"], per100: { kcal: 120, protein: 3.5, carbs: 20, fat: 3 }, en: "Rice pudding" },
    { names: ["أم علي", "ام علي"], per100: { kcal: 250, protein: 5, carbs: 30, fat: 12 }, en: "Om Ali" },
    { names: ["بسبوسة"], per100: { kcal: 350, protein: 4, carbs: 55, fat: 13 }, en: "Basbousa" },
    { names: ["كيك", "كيكة"], per100: { kcal: 371, protein: 5, carbs: 55, fat: 15 }, en: "Cake" },
    { names: ["بوظة", "جيلاتي"], per100: { kcal: 207, protein: 3.5, carbs: 24, fat: 11 }, en: "Ice cream (boza)" },
    { names: ["لحم", "لحم بقري"], pieceWeight: 120, per100: { kcal: 250, protein: 26, carbs: 0, fat: 15 }, en: "Beef (cooked)" },
    { names: ["سمنة", "سمن", "سمنه"], per100: { kcal: 876, protein: 0.3, carbs: 0, fat: 99.5 }, en: "Ghee" },
    { names: ["سكر"], per100: { kcal: 387, protein: 0, carbs: 100, fat: 0 }, pieceWeight: 5, en: "Sugar" },
    { names: ["كورن دوج"], per100: { kcal: 300, protein: 9, carbs: 25, fat: 18 }, en: "Corn dog" },
    { names: ["بوشار", "فشار"], per100: { kcal: 387, protein: 12, carbs: 78, fat: 4.5 }, en: "Popcorn" },

    // ===== أكلات شائعة كانت ناقصة (نوفمبر 2026) =====
    // Generic words people actually type. Longest-match keeps "جبنة بيضاء" and
    // "لحمة مفرومة" winning over these; they only fill in when nothing more
    // specific was written.
    { names: ["جبنة", "جبن"], pieceWeight: 30, per100: { kcal: 264, protein: 14, carbs: 4, fat: 21 }, en: "Cheese" },
    { names: ["فرخة كاملة", "دجاجة", "فرخة"], pieceWeight: 1000, per100: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 }, en: "Whole chicken" },
    { names: ["رنجة"], pieceWeight: 200, per100: { kcal: 190, protein: 22, carbs: 0, fat: 11 }, en: "Smoked herring" },
    { names: ["شوربة", "شوربة خضار"], pieceWeight: 250, per100: { kcal: 40, protein: 1.5, carbs: 6, fat: 1 }, en: "Soup" },
    { names: ["تين"], pieceWeight: 50, per100: { kcal: 74, protein: 0.8, carbs: 19, fat: 0.3 }, en: "Figs" },
    { names: ["بسلة"], per100: { kcal: 81, protein: 5, carbs: 14, fat: 0.4 }, en: "Peas" },
    { names: ["لوبيا"], per100: { kcal: 116, protein: 7.7, carbs: 21, fat: 0.5 }, en: "Black-eyed peas" },
    { names: ["قرنبيط"], per100: { kcal: 25, protein: 1.9, carbs: 5, fat: 0.3 }, en: "Cauliflower" },
    { names: ["كاليماري", "سيبيا"], per100: { kcal: 92, protein: 15.6, carbs: 3, fat: 1.4 }, en: "Squid" },
    { names: ["شكشوكة"], pieceWeight: 250, per100: { kcal: 120, protein: 6, carbs: 8, fat: 7 }, en: "Shakshuka" },
    { names: ["شيش طاووق"], per100: { kcal: 170, protein: 28, carbs: 3, fat: 5 }, en: "Shish tawook" },
    { names: ["فسيخ"], pieceWeight: 150, per100: { kcal: 250, protein: 30, carbs: 0, fat: 14 }, en: "Fesikh (salted fish)" },
    { names: ["ناجتس"], pieceWeight: 20, per100: { kcal: 296, protein: 15, carbs: 16, fat: 19 }, en: "Nuggets" },
    { names: ["ليمون"], pieceWeight: 60, per100: { kcal: 29, protein: 1.1, carbs: 9, fat: 0.3 }, en: "Lemon" },
    { names: ["خشاف"], pieceWeight: 250, per100: { kcal: 80, protein: 0.5, carbs: 20, fat: 0.1 }, en: "Khoshaf (dried fruit compote)" },
    { names: ["كريب", "كريب فراخ"], pieceWeight: 150, per100: { kcal: 250, protein: 8, carbs: 30, fat: 11 }, en: "Crepe" },
    { names: ["مقلوبة", "مقلوبة فراخ"], pieceWeight: 300, per100: { kcal: 180, protein: 7, carbs: 25, fat: 6 }, en: "Maqluba" },
    { names: ["بليلة"], pieceWeight: 250, per100: { kcal: 150, protein: 4, carbs: 27, fat: 3 }, en: "Belila (wheat pudding)" },
  ];

  const UNIT_GRAMS = {
    "جم": 1, "جرام": 1, "غرام": 1, "g": 1,
    "كيلو": 1000, "كجم": 1000,
    "كوب": 200, "كوباية": 200,
    "معلقة كبيرة": 15, "ملعقة كبيرة": 15,
    "معلقة صغيرة": 5, "ملعقة صغيرة": 5,
    "معلقة": 10, "ملعقة": 10,
    "طبق": 300, "صحن": 300, "علبة": 150, "كيس": 30, "شريحة": 30, "برطمان": 30,
  };
  // "نص فرخة"، "تلات أرباع طبق"، "ربع كيلو": fractions people write instead of numbers.
  const FRACTION_WORDS = { "نص": 0.5, "نصف": 0.5, "ربع": 0.25, "تلت": 0.33, "ثلث": 0.33, "تلات أرباع": 0.75, "ثلاثة أرباع": 0.75 };
  // "طبق كبير"، "كوباية صغيرة": the size word changes the portion, not the food.
  const SIZE_WORDS = { "كبير": 1.5, "كبيرة": 1.5, "كبيره": 1.5, "وسط": 1, "صغير": 0.75, "صغيرة": 0.75, "صغيره": 0.75 };
  // Written against the letter-folded text (ة→ه), so every word carries both endings.
  const UNIT_WORDS_RE = "(جم|جرام|غرام|g|كيلو|كجم|كوب|كوباي[ةه]|معلق[ةه] كبير[ةه]|ملعق[ةه] كبير[ةه]|معلق[ةه] صغير[ةه]|ملعق[ةه] صغير[ةه]|معلق[ةه]|ملعق[ةه]|حب[ةه]|حبات|رغيف|رغفان|قطع[ةه]|شريح[ةه]|كيس|علب[ةه]|طبق|صحن|برطمان)";
  // "تلات أرباع" arrives folded as "تلات ارباع".
  const FRACTION_RE = "(تلات ارباع|تلاته ارباع|ثلاث ارباع|ثلاثه ارباع|نصف|نص|ربع|تلت|ثلث)";
  const SIZE_RE = "(كبير|كبير[ةه]|وسط|صغير|صغير[ةه])";
  const AR_NUMBER_WORDS = { "واحد": 1, "واحدة": 1, "واحده": 1, "اتنين": 2, "أتنين": 2, "تلاتة": 3, "ثلاثة": 3, "أربعة": 4, "اربعة": 4, "خمسة": 5, "زوج": 2 };
  const DUAL_SUFFIX = /(تين|ين)$/; // e.g. حبتين، رغيفين → 2

  function normalizeDigits(text) {
    const map = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
    return text.replace(/[٠-٩]/g, (d) => map[d]);
  }

  // One-for-one Arabic letter folding so people can type the way they talk:
  // ة/ه, ى/ي, أ/إ/آ/ا. Every replacement keeps the same length, so match indexes
  // still line up with the text the user typed.
  const AR_LETTER_MAP = { "ة": "ه", "ى": "ي", "أ": "ا", "إ": "ا", "آ": "ا", "ؤ": "و", "ئ": "ي" };
  function normArabic(text) {
    return String(text ?? "").replace(/[ةىأإآؤئ]/g, (c) => AR_LETTER_MAP[c] || c);
  }

  // The input is folded before matching, so every lookup goes through a folded copy
  // of the table: the user's "معلقة" reaches the parser as "معلقه".
  function foldTable(table) {
    const out = {};
    for (const [k, v] of Object.entries(table)) out[normArabic(k).toLowerCase()] = v;
    return out;
  }
  const UNIT_GRAMS_F = foldTable(UNIT_GRAMS);
  const FRACTION_WORDS_F = foldTable(FRACTION_WORDS);
  const SIZE_WORDS_F = foldTable(SIZE_WORDS);
  const AR_NUMBER_WORDS_F = foldTable(AR_NUMBER_WORDS);

  // Arabic names plus the English name (lowercase, and without any bracketed part) so English input works.
  function foodAliases(food) {
    const out = [...food.names];
    if (typeof food.en === "string" && food.en) {
      const e = food.en.toLowerCase();
      const bare = e.replace(/\s*\(.*?\)\s*/g, " ").trim();
      for (const a of [e, bare]) if (a.length >= 3 && !out.includes(a)) out.push(a);
    }
    return out;
  }

  // The parser used to fold and lowercase every alias of every food on every call: roughly 350
  // normArabic + toLowerCase passes for one lookup. The guided diet builder asks for the same
  // foods hundreds of times while it sizes a 30 day plan, so that folding dominated the cost of
  // building a plan. The index below folds each alias once per food table version and keeps the
  // original alias next to it, so matching rules, order and lengths are exactly what they were.
  let aliasIndex = null;
  let aliasIndexKey = null;
  function foodAliasIndex() {
    const remote = activeRemoteFoods();
    const key = remoteContentStamp() + "|" + remote.length;
    if (aliasIndex && key === aliasIndexKey) return aliasIndex;
    const out = [];
    [...remote, ...FOOD_DB].forEach((food, order) => {
      for (const alias of foodAliases(food)) out.push({ food, alias, folded: normArabic(alias).toLowerCase(), order });
    });
    aliasIndex = out;
    aliasIndexKey = key;
    return out;
  }

  function parseFoodText(rawText) {
    const items = [];
    const usedRanges = [];
    // "نص كيلو" / "ربع كيلو" are how people say 500 g / 250 g; write them as grams
    // before the number reader runs so any food picks them up.
    const lower = normArabic(normalizeDigits(rawText))
      .replace(/نص\s*كيلو|نصف\s*كيلو/g, "500 جم")
      .replace(/ربع\s*كيلو/g, "250 جم")
      .toLowerCase();
    // Whole-word match only ("بيض" must not match inside "ابيض" or "بيضاء", "بط" not inside "بطاطا").
    const wordAt = (alias) => {
      let from = 0;
      for (;;) {
        const at = lower.indexOf(alias, from);
        if (at === -1) return -1;
        const tokStartAt = Math.max(lower.lastIndexOf(" ", at - 1), lower.lastIndexOf("،", at - 1), lower.lastIndexOf(",", at - 1)) + 1;
        const pre = lower.slice(tokStartAt, at);
        const preOk = pre === "" || (pre.length <= 3 && /^[وبلكف]*(ال)?$|^[وبلكف]+$/.test(pre) && pre !== "ا" && pre !== "أ");
        const post = lower.slice(at + alias.length);
        const postOk = /^(?:ة|ه|ات|تين|ين|تان|ان)?(?:\s|$|[،,.:;!؟?\d])/.test(post);
        if (preOk && postOk) return at;
        from = at + 1;
      }
    };
    // Longest alias first so "فراخ مقلية" wins over the shorter "فراخ"; one item per food; text order kept.
    const cands = [];
    for (const entry of foodAliasIndex()) { const at = wordAt(entry.folded); if (at !== -1) cands.push({ food: entry.food, alias: entry.alias, idx: at, order: entry.order }); }
    cands.sort((a, b) => b.alias.length - a.alias.length || a.order - b.order);
    const chosen = []; const seenFood = new Set();
    for (const c of cands) {
      if (seenFood.has(c.food)) continue;
      if (chosen.some((r) => c.idx < r.idx + r.alias.length && c.idx + c.alias.length > r.idx)) continue;
      seenFood.add(c.food); chosen.push(c);
    }
    // "2 رغيف عيش بلدي": "عيش بلدي" already describes the bread, so the generic
    // "رغيف"/"عيش"/"خبز" entry sitting right before it is the same bread counted
    // twice (180g بلدي + 180g رغيف). Drop the generic head when a more specific
    // match starts immediately after it; the specific one keeps the quantity.
    const GENERIC_BREAD_HEADS = new Set(["رغيف", "عيش", "خبز"]);
    const finalCands = chosen.filter((c) => {
      if (!GENERIC_BREAD_HEADS.has(c.alias)) return true;
      const end = c.idx + c.alias.length;
      // Only a head that is glued to the next word (just a space between them) is
      // part of that phrase. "رغيف وجبنة" is bread and cheese, so the و keeps both.
      return !chosen.some((o) => o !== c && o.idx >= end && o.idx - end <= 2 && /^\s*$/.test(lower.slice(end, o.idx)));
    });
    finalCands.sort((a, b) => a.order - b.order);
    for (const { food, alias, idx } of finalCands) {
      {
        usedRanges.push({ start: idx, end: idx + alias.length });

        // look at a small window before the match for a quantity/unit
        // the alias may carry a one-letter Arabic prefix (أرز, بالرز, وبيض): read the quantity before the whole word
        const tokStart = Math.max(lower.lastIndexOf(" ", idx - 1), lower.lastIndexOf("،", idx - 1), lower.lastIndexOf(",", idx - 1)) + 1;
        const prefix = lower.slice(tokStart, idx);
        // "و" starts a new item: the quantity before it belongs to the previous
        // food, so the look-back window starts after the و. "200 جم مكرونة وصدر
        // فراخ 150 جم" used to give the chicken the pasta's 250 جم.
        const startsWithWaw = /^و/.test(prefix);
        const wordStart = startsWithWaw ? tokStart + 1 : prefix.length <= 3 && /^[وبلكفاأ]*$/.test(prefix) ? tokStart : idx;
        const windowStart = Math.max(0, wordStart - 18);
        const before = lower.slice(windowStart, wordStart);
        let grams = null;

        const numMatch = before.match(new RegExp("(\\d+(\\.\\d+)?)\\s*" + UNIT_WORDS_RE + "?\\s*$"));
        // quantity written after the food: "رز 200 جم", "بيض 3"
        const afterMatch = numMatch ? null : lower.slice(idx + alias.length, idx + alias.length + 16).match(new RegExp("^\\s*(\\d+(\\.\\d+)?)\\s*" + UNIT_WORDS_RE + "?(?=\\s|$|[،,و])"));
        const qty = numMatch || afterMatch;
        if (qty) {
          const n = parseFloat(qty[1]);
          const unit = qty[3];
          if (unit && UNIT_GRAMS_F[unit] !== undefined) grams = n * UNIT_GRAMS_F[unit];
          else if (food.pieceWeight) grams = n * food.pieceWeight;
          else grams = n >= 20 ? n : n * 100; // bare number: 20 or more is grams, small numbers are 100g servings
        } else {
          // "نص فرخة"، "تلات أرباع طبق"، "ربع كيلو"
          const fracMatch = before.match(new RegExp(FRACTION_RE + "\\s*" + UNIT_WORDS_RE + "?\\s*$"));
          if (fracMatch) {
            const frac = FRACTION_WORDS_F[fracMatch[1]];
            const unit = fracMatch[2];
            if (unit && UNIT_GRAMS_F[unit] !== undefined) grams = frac * UNIT_GRAMS_F[unit];
            else if (food.pieceWeight) grams = frac * food.pieceWeight;
            else grams = frac * 100;
          }
          // check for dual/plural word forms like "حبتين" or Arabic number words
          const wordMatch = grams === null ? before.match(/(واحد[ةه]?|اتنين|أتنين|تلاتة|ثلاثة|أربعة|اربعة|خمسة|زوج|\S*تين|\S*ين)\s*$/) : null;
          if (wordMatch) {
            const w = wordMatch[1];
            let n = AR_NUMBER_WORDS_F[w];
            if (n === undefined && DUAL_SUFFIX.test(w)) n = 2;
            if (n && food.pieceWeight) grams = n * food.pieceWeight;
          }
        }
        if (grams === null) {
          // A unit word with no number is one of that unit: "علبة تونة" is one can,
          // "شريحة جبنة" is one slice, "كوب لبن" is one cup.
          const bareUnit = before.match(new RegExp(UNIT_WORDS_RE + "\\s*(?:" + SIZE_RE + "\\s*)?$"));
          if (bareUnit && UNIT_GRAMS_F[bareUnit[1]] !== undefined) grams = UNIT_GRAMS_F[bareUnit[1]];
        }
        if (grams === null) {
          grams = food.pieceWeight || 100; // default: 1 piece or 100g serving
        }

        // "طبق كبير"، "كوباية صغيرة"، "شيبسي صغير": the size word scales the portion,
        // whether it comes before the food or right after it.
        const sizeRe = new RegExp(SIZE_RE + "\\s*" + UNIT_WORDS_RE + "?\\s*$");
        const sizeBefore = before.match(sizeRe);
        const sizeAfter = lower.slice(idx + alias.length, idx + alias.length + 12).match(new RegExp("^\\s*" + SIZE_RE));
        if (sizeBefore) grams *= SIZE_WORDS_F[sizeBefore[1]] || 1;
        else if (sizeAfter) grams *= SIZE_WORDS_F[sizeAfter[1]] || 1;

        const factor = grams / 100;
        items.push({
          name: food.names.includes(alias) ? alias : food.names[0],
          grams: Math.round(grams),
          kcal: Math.round(food.per100.kcal * factor),
          protein: Math.round(food.per100.protein * factor * 10) / 10,
          carbs: Math.round(food.per100.carbs * factor * 10) / 10,
          fat: Math.round(food.per100.fat * factor * 10) / 10,
        });
      }
    }
    return items;
  }

  // English display name for a stored food alias; raw Arabic stays in logs.
  function foodDisplayName(name) {
    if (!isEn() || !name) return name;
    for (const food of [...activeRemoteFoods(), ...FOOD_DB]) {
      if (food.en && foodAliases(food).includes(name)) return food.en;
    }
    return name;
  }

  // Where a food's numbers come from: "nni" means a published food-composition table,
  // "recipe" means a hand-written estimate from a typical recipe. Null when the entry
  // carries no marker, which is the extra reference entries added to FOOD_DB by hand.
  function foodSource(name) {
    if (!name) return null;
    for (const food of [...activeRemoteFoods(), ...FOOD_DB]) {
      if (foodAliases(food).includes(name)) return food.src || null;
    }
    return null;
  }

  const XP_DAILY_CAP = 10;
  // Goal modes live in lib/goalModes so the macro calculator reads the same numbers.

  // Goal counts as reached when within 0.5 kg, or passed in the direction of the goal.
  function goalReached(goal, logs) {
    if (goal == null || !logs.length) return false;
    const first = logs[0].weight, last = logs.at(-1).weight;
    if (Math.abs(last - goal) <= 0.5) return true;
    return goal < first ? last < goal : last > goal;
  }
  function shiftDate(iso, delta) {
    return shiftISO(iso, delta);
  }

  const SEED_EXERCISES = [
    // ===== صدر =====
    { id: "bench-press-barbell", name: "بنش برس بار", muscle: "chest", muscleLabel: "صدر", secondary: "ترايسبس", sets: 4, reps: 8, custom: false, equipment: "بار", difficulty: "متوسط", description: "الحركة الأساسية لبناء الصدر بالكامل، وأفضل حركة لقياس تقدمك في قوة الدفع.", instructions: ["استلقِ على البنش والقدمين ثابتين على الأرض.", "امسك البار بمسافة أعرض من الكتفين قليلًا.", "أنزل البار ببطء لمنتصف الصدر.", "ادفع البار لأعلى بقوة حتى فرد الذراعين بالكامل."] },
    { id: "incline-dumbbell-press", name: "بنش برس دمبل مائل", muscle: "chest", muscleLabel: "صدر علوي", secondary: "أكتاف", sets: 3, reps: 10, custom: false, equipment: "دمبل", difficulty: "متوسط", description: "يستهدف الجزء العلوي من الصدر بزاوية ميل 30-45 درجة.", instructions: ["اضبط البنش بزاوية 30-45 درجة.", "امسك الدمبلين فوق الصدر العلوي.", "أنزل الدمبلين ببطء لجانب الصدر.", "ادفع لأعلى مع الحفاظ على انقباض الصدر."] },
    { id: "cable-crossover", name: "كابل كروس أوفر", muscle: "chest", muscleLabel: "صدر داخلي", secondary: "", sets: 3, reps: 12, custom: false, equipment: "كابل", difficulty: "متوسط", description: "حركة عزل ممتازة لنحت الخط الداخلي للصدر.", instructions: ["اضبط البكرات لأعلى نقطة.", "اسحب المقابض لأسفل وللداخل أمام الجسم.", "اضغط في منتصف الصدر لثانية.", "ارجع ببطء لوضع البداية."] },
    { id: "pushup", name: "ضغط (Push-up)", muscle: "chest", muscleLabel: "صدر", secondary: "ترايسبس", sets: 3, reps: 15, custom: false, equipment: "وزن الجسم", difficulty: "مبتدئ", description: "حركة أساسية لا تحتاج معدات، رائعة للمبتدئين وللإحماء.", instructions: ["ابدأ في وضع اللوح الخشبي (Plank).", "اليدين أعرض من الكتفين قليلًا.", "انزل بجسمك كله كوحدة واحدة.", "ادفع لأعلى حتى فرد الذراعين."] },

    // ===== ظهر =====
    { id: "lat-pulldown", name: "سحب أمامي (Lat Pulldown)", muscle: "back", muscleLabel: "ظهر علوي", secondary: "بايسبس", sets: 4, reps: 10, custom: false, equipment: "جهاز", difficulty: "مبتدئ", description: "بديل ممتاز للعقلة، يبني عرض الظهر (اللاتس).", instructions: ["امسك البار بمسافة أعرض من الكتفين.", "اجلس وثبّت الركبتين تحت الوسادة.", "اسحب البار لأعلى الصدر مع فتح الصدر.", "ارجع ببطء لوضع البداية دون ارتداد."] },
    { id: "deadlift", name: "ديدليفت", muscle: "back", muscleLabel: "ظهر سفلي", secondary: "أرجل خلفية", sets: 4, reps: 6, custom: false, equipment: "بار", difficulty: "متقدم", description: "من أقوى حركات بناء القوة الكلية، تشغّل الظهر والأرجل والجذع معًا.", instructions: ["قف والبار قريب من قصبة الرجل.", "امسك البار والظهر مستقيم تمامًا.", "ادفع بالأرض وارفع البار قريبًا من الجسم.", "قف بشكل كامل ثم أنزل ببطء وتحكم."] },
    { id: "barbell-row", name: "باربل رو (انحناء)", muscle: "back", muscleLabel: "ظهر أوسط", secondary: "بايسبس", sets: 4, reps: 10, custom: false, equipment: "بار", difficulty: "متوسط", description: "يبني سمك الظهر الأوسط ويحسّن القوة السحبية بشكل عام.", instructions: ["انحنِ للأمام بزاوية 45 درجة والظهر مستقيم.", "امسك البار بيد مقلوبة قليلًا.", "اسحب البار تجاه البطن.", "أنزل ببطء وتحكم تام."] },
    { id: "pullup", name: "عقلة (Pull-up)", muscle: "back", muscleLabel: "ظهر علوي", secondary: "بايسبس", sets: 3, reps: 8, custom: false, equipment: "وزن الجسم", difficulty: "متقدم", description: "من أفضل حركات وزن الجسم لبناء عرض الظهر والقوة السحبية.", instructions: ["علّق نفسك من البار بمسك أعرض من الكتفين.", "اسحب جسمك لأعلى حتى الذقن فوق البار.", "انزل ببطء وتحكم كامل.", "حافظ على الجذع مشدود طول الحركة."] },

    // ===== أكتاف =====
    { id: "shoulder-press-barbell", name: "ضغط أكتاف بار", muscle: "shoulders", muscleLabel: "أكتاف أمامية", secondary: "", sets: 3, reps: 10, custom: false, equipment: "بار", difficulty: "متوسط", description: "الحركة الأساسية لبناء حجم وقوة الأكتاف بالكامل.", instructions: ["اجلس أو قف والبار عند مستوى الأكتاف.", "ادفع البار لأعلى حتى فرد الذراعين.", "تجنب قوس الظهر الزائد.", "أنزل ببطء لمستوى الأكتاف."] },
    { id: "lateral-raise", name: "رفرفة جانبية دمبل", muscle: "shoulders", muscleLabel: "أكتاف جانبية", secondary: "", sets: 4, reps: 15, custom: false, equipment: "دمبل", difficulty: "مبتدئ", description: "حركة عزل لتوسيع الكتف الجانبي وإعطاء شكل أعرض للجسم.", instructions: ["قف والدمبلين بجانب الجسم.", "ارفع الذراعين للجانب حتى مستوى الكتف.", "لا تستخدم زخم الجسم.", "أنزل ببطء وتحكم."] },
    { id: "rear-delt-fly", name: "رفرفة خلفية (Rear Delt Fly)", muscle: "shoulders", muscleLabel: "أكتاف خلفية", secondary: "ظهر أوسط", sets: 3, reps: 15, custom: false, equipment: "دمبل", difficulty: "مبتدئ", description: "تستهدف الكتف الخلفي المهمل غالبًا، وتحسّن وضعية الظهر.", instructions: ["انحنِ للأمام قليلًا والذراعين متدليتين.", "ارفع الذراعين للجانب مع الشد على الكتف الخلفي.", "اضغط الكتفين معًا لثانية.", "أنزل ببطء."] },

    // ===== أرجل =====
    { id: "squat-barbell", name: "سكوات بار", muscle: "legs", muscleLabel: "أرجل (كواد)", secondary: "مؤخرة", sets: 4, reps: 8, custom: false, equipment: "بار", difficulty: "متوسط", description: "ملك حركات الأرجل، يبني القوة والحجم لكامل الجزء السفلي.", instructions: ["ضع البار على أعلى الظهر (Traps).", "انزل بالمؤخرة للخلف وللأسفل.", "حافظ على الركبتين في اتجاه القدمين.", "ادفع بالأرض للصعود لوضع الوقوف."] },
    { id: "leg-press", name: "ليج برس (Leg Press)", muscle: "legs", muscleLabel: "أرجل (كواد)", secondary: "مؤخرة", sets: 4, reps: 12, custom: false, equipment: "جهاز", difficulty: "مبتدئ", description: "بديل آمن للسكوات، ممتاز لزيادة الحجم بدون ضغط كبير على الظهر.", instructions: ["اجلس والقدمين على المنصة بعرض الكتفين.", "افرد الركبتين دون قفل كامل.", "انزل حتى زاوية 90 درجة.", "ادفع للأعلى بالكعبين."] },
    { id: "romanian-deadlift", name: "رومانيان ديدليفت", muscle: "legs", muscleLabel: "أرجل خلفية", secondary: "مؤخرة", sets: 3, reps: 10, custom: false, equipment: "بار", difficulty: "متوسط", description: "يستهدف عضلات الفخذ الخلفية (Hamstrings) والمؤخرة بشكل مباشر.", instructions: ["امسك البار والركبتين مثنيّة قليلًا فقط.", "انزل البار مع دفع المؤخرة للخلف.", "حافظ على الظهر مستقيم طول الحركة.", "ارجع للوقوف بالضغط على المؤخرة."] },
    { id: "calf-raise", name: "رفرفة سمانة (Calf Raise)", muscle: "legs", muscleLabel: "سمانة", secondary: "", sets: 4, reps: 15, custom: false, equipment: "جهاز", difficulty: "مبتدئ", description: "حركة عزل لبناء عضلة السمانة السفلية.", instructions: ["قف وأطراف القدم على حافة مرتفعة.", "انزل الكعبين لأقصى مدى.", "ارتفع على أطراف الأصابع لأعلى نقطة.", "اثبت لثانية ثم انزل ببطء."] },

    // ===== ذراعين =====
    { id: "barbell-curl", name: "كيرل بار (Barbell Curl)", muscle: "arms", muscleLabel: "بايسبس", secondary: "", sets: 3, reps: 10, custom: false, equipment: "بار", difficulty: "مبتدئ", description: "الحركة الأساسية والأشهر لبناء حجم البايسبس.", instructions: ["قف والبار ممسوك بمسافة الكتفين.", "ارفع البار لأعلى مع تثبيت المرفقين.", "اضغط البايسبس في القمة.", "أنزل ببطء وتحكم."] },
    { id: "tricep-pushdown", name: "تراي بوش داون (كابل)", muscle: "arms", muscleLabel: "ترايسبس", secondary: "", sets: 3, reps: 12, custom: false, equipment: "كابل", difficulty: "مبتدئ", description: "حركة عزل فعّالة لبناء الرأس الجانبي للترايسبس.", instructions: ["قف قريبًا من البكرة والمرفقين ثابتين بجانب الجسم.", "ادفع البار لأسفل حتى فرد الذراعين.", "اضغط الترايسبس في الأسفل.", "ارجع ببطء للأعلى."] },
    { id: "hammer-curl", name: "هامر كيرل (Hammer Curl)", muscle: "arms", muscleLabel: "بايسبس وساعد", secondary: "", sets: 3, reps: 12, custom: false, equipment: "دمبل", difficulty: "مبتدئ", description: "يستهدف البايسبس والساعد معًا بمسكة محايدة.", instructions: ["امسك الدمبلين بمسكة محايدة (كف لكف).", "ارفع الذراعين مع تثبيت المرفقين.", "اضغط لثانية في القمة.", "أنزل ببطء وتحكم."] },
    { id: "dips", name: "ديبس (Dips)", muscle: "arms", muscleLabel: "ترايسبس وصدر", secondary: "صدر", sets: 3, reps: 10, custom: false, equipment: "وزن الجسم", difficulty: "متقدم", description: "حركة مركبة قوية لبناء الترايسبس والصدر السفلي.", instructions: ["ارفع جسمك على متوازي القضبان بذراعين مفرودتين.", "انزل ببطء حتى زاوية 90 درجة بالمرفق.", "ادفع لأعلى حتى فرد الذراعين بالكامل.", "حافظ على الجذع منتصبًا قليلًا لاستهداف الترايسبس."] },

    // ===== بطن =====
    { id: "plank", name: "بلانك (Plank)", muscle: "core", muscleLabel: "بطن", secondary: "", sets: 3, reps: 30, custom: false, equipment: "وزن الجسم", difficulty: "مبتدئ", description: "حركة ثبات أساسية لبناء قوة الجذع والاستقرار.", instructions: ["استلقِ على البطن ثم ارتفع على الساعدين.", "حافظ على الجسم في خط مستقيم واحد.", "شد عضلات البطن طول الوقت.", "تنفس بشكل طبيعي وثبّت المدة المطلوبة (بالثواني)."] },
    { id: "hanging-leg-raise", name: "رفع أرجل معلق", muscle: "core", muscleLabel: "بطن سفلي", secondary: "", sets: 3, reps: 12, custom: false, equipment: "وزن الجسم", difficulty: "متقدم", description: "يستهدف البطن السفلي بشكل مباشر وفعّال جدًا.", instructions: ["علّق نفسك من البار بذراعين مفرودتين.", "ارفع الأرجل لأعلى دون تأرجح.", "اضغط البطن في القمة.", "أنزل ببطء وتحكم تام."] },
    { id: "cable-crunch", name: "كرانش كابل", muscle: "core", muscleLabel: "بطن علوي", secondary: "", sets: 3, reps: 15, custom: false, equipment: "كابل", difficulty: "متوسط", description: "يسمح بإضافة مقاومة تدريجية على البطن العلوي.", instructions: ["اركع أمام البكرة وامسك الحبل خلف الرقبة.", "انحنِ للأمام بالانقباض على البطن فقط.", "لا تستخدم الذراعين أو الوركين للسحب.", "ارجع ببطء للوضع المستقيم."] },
    ...EXTRA_EXERCISES,
    ...GYM_EXPANSION,
    ...GYM_EXPANSION_MORE,
    ...CARDIO_EXERCISES_44,
    ...WOMEN_EXERCISES,
  ];

  const MUSCLE_META = {
    cardio: { label: "كارديو", color: "#f59e0b", light: "#fde6b6" },
    chest: { label: "صدر", color: "#E6C877", light: "#F4E6B8" },
    back: { label: "ظهر", color: "#7FB58A", light: "#BFE0C5" },
    shoulders: { label: "أكتاف", color: "#D08B5B", light: "#EBC2A3" },
    legs: { label: "أرجل", color: "#B8923F", light: "#E0C885" },
    arms: { label: "ذراعين", color: "#C27C8A", light: "#E6B8C1" },
    core: { label: "بطن", color: "#6FB5AE", light: "#B5DDD9" },
  };

  // ===== i18n dictionary (interface chrome — labels/buttons/nav) =====
  const I18N = {
    nav_home: { ar: "الرئيسية", en: "Home" },
    nav_exercises: { ar: "التمارين", en: "Exercises" },
    nav_stats: { ar: "الإحصائيات", en: "Stats" },
    nav_profile: { ar: "حسابي", en: "Profile" },

    ex_title: { ar: "التمارين", en: "Exercises" },
    ex_search_ph: { ar: "دور على تمرين...", en: "Search exercises..." },
    ex_filter_all: { ar: "الكل", en: "All" },
    ex_filter_chest: { ar: "صدر", en: "Chest" },
    ex_filter_back: { ar: "ظهر", en: "Back" },
    ex_filter_shoulders: { ar: "أكتاف", en: "Shoulders" },
    ex_filter_legs: { ar: "أرجل", en: "Legs" },
    ex_filter_arms: { ar: "ذراعين", en: "Arms" },
    ex_filter_core: { ar: "بطن", en: "Core" },
    ex_empty: { ar: 'مفيش تمارين في القسم ده لسه.<br/>دوس على + فوق عشان تضيف تمرين جديد.', en: 'No exercises in this section yet.<br/>Tap + above to add a new exercise.' },
    ex_add_title: { ar: "إضافة تمرين جديد", en: "Add New Exercise" },
    ex_add_name_label: { ar: "اسم التمرين", en: "Exercise name" },
    ex_add_muscle_label: { ar: "العضلة الأساسية", en: "Primary muscle" },
    ex_add_secondary_label: { ar: "عضلات مساعدة (اختياري)", en: "Secondary muscles (optional)" },
    ex_add_sets_label: { ar: "مجموعات", en: "Sets" },
    ex_add_reps_label: { ar: "تكرارات", en: "Reps" },
    ex_add_cancel: { ar: "إلغاء", en: "Cancel" },
    ex_add_save: { ar: "إضافة التمرين", en: "Add Exercise" },
    ex_delete_hint: { ar: "اضغط مطوّل على أي تمرين لحذفه", en: "Long-press any exercise to delete it" },
    ex_active_program: { ar: "البرنامج الحالي", en: "Active Program" },
    ex_change_program: { ar: "تغيير", en: "Change" },

    detail_media_tag: { ar: "توضيح الحركة", en: "Movement guide" },
    detail_steps_title: { ar: "طريقة الأداء الصحيح", en: "How to perform it" },
    detail_log_title: { ar: "تسجيل الأداء", en: "Log Performance" },
    detail_log_btn: { ar: "تسجيل هذه المجموعة", en: "Log this set" },
    detail_muscles_primary: { ar: "أساسية", en: "Primary" },
    detail_muscles_secondary: { ar: "مساعدة", en: "Secondary" },

    prog_title: { ar: "برامج التدريب الجاهزة", en: "Ready Training Programs" },
    prog_sub: { ar: "اختار برنامج وطبّقه تلقائيًا على جدولك", en: "Pick a program and apply it to your schedule" },
    prog_apply: { ar: "تطبيق البرنامج", en: "Apply Program" },
    prog_applied: { ar: "مطبّق حاليًا ✓", en: "Currently Applied ✓" },
    prog_details: { ar: "التفاصيل", en: "Details" },
    prog_close: { ar: "إغلاق", en: "Close" },
    prog_recommended: { ar: "موصى به لك", en: "Recommended for you" },

    settings_title: { ar: "الإعدادات", en: "Settings" },
    settings_lang: { ar: "اللغة والوحدات", en: "Language & Units" },
    settings_notif: { ar: "الإشعارات والتذكيرات", en: "Notifications & Reminders" },
    settings_programs: { ar: "برامج التدريب الجاهزة", en: "Ready Training Programs" },
    settings_contact_dev: { ar: "تواصل مع المطور", en: "Contact Developer" },
    settings_reset: { ar: "إعادة تعيين كل البيانات", en: "Reset All Data" },
    edit_profile_btn: { ar: "تعديل الملف الشخصي", en: "Edit Profile" },
    edit_gender_label: { ar: "الجنس", en: "Gender" },
    edit_gender_male: { ar: "راجل", en: "Male" },
    edit_gender_female: { ar: "ست", en: "Female" },

    ai_title: { ar: "مقترحات", en: "Suggestions" },
    ai_status: { ar: "متصل الآن", en: "Online now" },
    ai_input_ph: { ar: "اكتب سؤالك أو مكوّنات وجبتك...", en: "Type your question or your meal..." },

    home_day_streak: { ar: "يوم متتالي", en: "day streak" },
    home_best: { ar: "أعلى رقم", en: "Best" },
    home_fat: { ar: "الدهون", en: "Fat" },
    home_goal: { ar: "الهدف", en: "Goal" },
    home_log_exercise: { ar: "تسجيل تمرين", en: "Log Exercise" },
    home_log_weight: { ar: "تسجيل وزن", en: "Log Weight" },
    home_body_measurements: { ar: "قياسات الجسم", en: "Body Measurements" },
    home_details: { ar: "التفاصيل", en: "Details" },
    home_body_fat: { ar: "دهون الجسم", en: "Body Fat" },
    home_month_change: { ar: "تغيّر الشهر", en: "Month Change" },
    home_recent_workout: { ar: "آخر تمرين مسجّل", en: "Recent Workout" },
    home_view_all: { ar: "عرض الكل", en: "View All" },
    home_empty_workout: { ar: 'لسه ما سجلتش أي تمرين. دوس "تسجيل تمرين" وابدأ.', en: 'No workouts logged yet. Tap "Log Exercise" to start.' },
    home_log_today_weight: { ar: "تسجيل وزن اليوم", en: "Log Today's Weight" },
    home_body_fat_optional: { ar: "نسبة الدهون % (اختياري)", en: "Body fat % (optional)" },
    home_cancel: { ar: "إلغاء", en: "Cancel" },
    home_save: { ar: "حفظ", en: "Save" },
  };

  function tr(key) {
    const lang = load().settings.lang || "ar";
    const entry = I18N[key];
    if (!entry) return key;
    return entry[lang] || entry.ar;
  }

  function applyI18n() {
    const lang = load().settings.lang || "ar";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    // textContent, not innerHTML — this whole function is legacy/unused in the
    // React app (see useI18n.jsx), kept only so the ported store still matches
    // its original public API 1:1. Using textContent here means even if
    // something ever calls it again, it can't inject markup.
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = tr(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.placeholder = tr(el.getAttribute("data-i18n-ph"));
    });
  }

  function slugify(name) {
    return "ex-" + name.trim().toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 40) + "-" + Math.random().toString(36).slice(2, 6);
  }

  // =========================================================
  // In-memory cache (Sprint 3 — performance).
  //
  // Lifecycle: `cachedState` is the single in-memory representation of the
  // current state once populated. It starts `null` (cold — nothing loaded
  // yet). The first load() call parses localStorage once, runs the same
  // migration/backfill logic as before, and populates the cache. Every
  // subsequent load() call — from any getter, any mutator, any sync merge —
  // returns that same cached object directly: zero JSON.parse.
  //
  // Synchronization guarantee: save() is the ONLY path that persists to
  // localStorage, and it updates `cachedState` to the exact state object
  // being saved BEFORE notifying changeListeners (Sprint 1's useStoreVersion
  // and syncManager's push-scheduling both rely on listeners firing only
  // after the cache already reflects the new state). Since mutators do
  // `const s = load(); /* mutate s */ ; save(s);`, and load() now returns
  // the live cached object, `s` IS `cachedState` — mutations are visible
  // immediately, and save() simply confirms/persists them.
  //
  // Getters must never be given a reason to mutate what they read (none in
  // this file do — verified: every getter that builds a list allocates its
  // own new array before sorting/pushing into it). Consuming code (pages)
  // must treat anything returned from a Store getter as read-only for the
  // same reason — this was already implicitly true before caching (mutating
  // a stale snapshot did nothing), and is now load-bearing.
  //
  // Invalidation: normally never needed — every mutation path in this file
  // already flows through save(), which keeps the cache correct across
  // local writes, remote sync merges (mergeXFromRemote), migration, and
  // resetAllData() (all of them end in save()). If save() itself fails
  // (e.g. localStorage quota exceeded), the cache is invalidated so the
  // next load() re-derives from whatever is actually on disk, rather than
  // keeping an in-memory mutation that never made it to persistent storage.
  // For any other exceptional case (tests, future direct-storage tooling),
  // call invalidateCache() below instead of resetting cache state ad hoc
  // elsewhere in the codebase.
  let cachedState = null;
  // Bumped whenever the state changes. Derived reads that are expensive to rebuild
  // (the exercise library, a program's days) memoise on it, so they can never serve
  // a stale answer: any save or reload makes every cached derivation miss once.
  let stateVersion = 0;
  let exercisesCache = { key: "", list: null };
  const programDaysCache = new Map();
  const programTemplateCache = new Map();
  function copyTemplate(days) {
    return days.map((d) => ({
      ...d,
      exerciseIds: (d.exerciseIds || []).slice(),
      plan: { ...(d.plan || {}) },
      ...(d.missing ? { missing: d.missing.slice() } : {}),
    }));
  }

  /** Explicit escape hatch: forces the next load() to re-read from
      localStorage instead of serving the in-memory cache. Not used by any
      normal code path in this file today (every mutation already goes
      through save(), which keeps the cache correct) — this exists as the
      single, documented place to invalidate the cache for exceptional
      cases, instead of scattering `cachedState = null` throughout. */
  function invalidateCache() {
    cachedState = null;
    stateVersion += 1;
    programTemplateCache.clear();
  }

  function load() {
    if (cachedState) return cachedState;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        const s = defaultState();
        save(s);
        return s;
      }
      const parsed = JSON.parse(raw);
      if(!validSavedState(parsed))throw Error('invalid_saved_state');
      parsed.weightLogs??=[];parsed.workoutDays??=[];parsed.exerciseLogs??={};
      if (!parsed.exercises) parsed.exercises = SEED_EXERCISES.slice();
      parsed.customPrograms ??= [];
      if (!parsed.profile) parsed.profile = defaultState().profile;
      if (parsed.profile.heightCm === undefined) parsed.profile.heightCm = null;
      if (!parsed.profile.memberSince) parsed.profile.memberSince = todayISO();
      if (parsed.profile.username === undefined) parsed.profile.username = "";
      if (parsed.profile.bio === undefined) parsed.profile.bio = "";
      if (parsed.profile.avatar === undefined) parsed.profile.avatar = null;
      if (parsed.profile.cover === undefined) parsed.profile.cover = null;
      if (parsed.profile.coverGradient === undefined) parsed.profile.coverGradient = "g1";
      if (parsed.profile.gender === undefined) parsed.profile.gender = null;
      if (!parsed.prHistory) parsed.prHistory = [];
      if (parsed.activeProgramId === undefined) parsed.activeProgramId = null;
      if (!parsed.settings) parsed.settings = { unit: "kg", notifEnabled: true, notifTime: "19:00", lang: "ar" };
      if (parsed.settings.unit === undefined) parsed.settings.unit = "kg";
      if (parsed.settings.notifEnabled === undefined) parsed.settings.notifEnabled = true;
      if(parsed.settings.notificationsMaster===undefined)parsed.settings.notificationsMaster=true;
      if(parsed.settings.weeklyReportOn===undefined)parsed.settings.weeklyReportOn=true;
      if(parsed.settings.inactivityOn===undefined)parsed.settings.inactivityOn=true;
      if (parsed.settings.notifTime === undefined) parsed.settings.notifTime = "19:00";
      if (parsed.settings.lang === undefined) parsed.settings.lang = "ar";
      if (parsed.settings.equipment === undefined) parsed.settings.equipment = null;
      if (!parsed.foodLog) parsed.foodLog = [];
      if (!Array.isArray(parsed.savedMeals)) parsed.savedMeals = [];
      if (!Array.isArray(parsed.cheatDays)) parsed.cheatDays = [];
      if (!parsed.deletedExerciseIds) parsed.deletedExerciseIds = [];
      if (!parsed.pendingDeletes) parsed.pendingDeletes = { weight: [], food: [], exerciseLogs: [], prs: [] };
      for (const k of ["weight", "food", "exerciseLogs", "prs"]) if (!parsed.pendingDeletes[k]) parsed.pendingDeletes[k] = [];
      // Backfill: merge any newly-added built-in exercises (and new fields on
      // already-known ones) into existing users' libraries. Never touches
      // custom exercises the user added themselves, and respects exercises
      // they deliberately deleted (deletedExerciseIds tombstones).
      {
        const tombstoned = new Set(parsed.deletedExerciseIds);
        const byId = new Map(parsed.exercises.map((e) => [e.id, e]));
        SEED_EXERCISES.forEach((seed) => {
          if (tombstoned.has(seed.id)) return;
          const existing = byId.get(seed.id);
          if (!existing) {
            parsed.exercises.push({ ...seed });
          } else {
            // add any new metadata fields (equipment/difficulty/etc.) without
            // overwriting anything the user may have customized.
            for (const k of ["equipment", "difficulty", "description", "instructions", "only", "venue"]) {
              if (existing[k] === undefined && seed[k] !== undefined) existing[k] = seed[k];
            }
          }
        });
      }
      return (cachedState = parsed);
    } catch (e) {
      // Never overwrite the only saved history with defaults after a parse or
      // migration failure. Leave the original bytes intact for recovery.
      cachedState=null;
      throw Error('Saved data could not be opened. Your original copy has not been changed.',{cause:e});
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      // Update the cache BEFORE notifying listeners (Sprint 1's
      // useStoreVersion and syncManager both react to onChange, and must
      // see the new state as already-current when they do).
      cachedState = state;
      stateVersion += 1;
      changeListeners.forEach((fn) => {
        try { fn(state); } catch (e) { console.error("gymak store change listener failed", e); }
      });
      return true;
    } catch (e) {
      console.error("gymak store save failed", e);
      try { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("gymak-save-failed")); } catch (_) {}
      // The write to localStorage did not happen, so the in-memory cache
      // must not be trusted as "the current state" either — invalidate it
      // so the next load() re-derives from whatever is actually persisted
      // on disk, instead of silently keeping an unpersisted mutation live
      // in memory until the app is closed and reopened.
      invalidateCache();
      return false;
    }
  }

  // Sync-support: every save() call notifies subscribers. The sync engine
  // uses this to debounce a push after local writes — added here (one hook
  // point) instead of touching each of the 40+ individual mutator methods.
  const changeListeners = new Set();

  const Store = {
    get() {
      return load();
    },

    // ===== Exercise catalog =====
    // By default this is the library the user chose to see: hidden exercises are
    // left out. Pass { includeHidden: true } where a hidden exercise still has to
    // resolve (a program that calls for it, a running workout, a detail page).
    getExercises(opts) {
      const includeHidden = !!(opts && opts.includeHidden);
      const st = load();
      const gender = st.profile && st.profile.gender;
      // Building the visible library means merging, filtering and normalising every
      // exercise, which costs about 20ms. Every screen that lists exercises asked for
      // it again, so the result is memoised per state version and per language, and
      // each caller still gets its own copy of the records, exactly as before.
      const key = `${stateVersion}|${isEn() ? "en" : "ar"}|${ownerView ? 1 : 0}|${gender || ""}|${includeHidden ? 1 : 0}`;
      if (exercisesCache.key === key) return exercisesCache.list.map((e) => ({ ...e }));
      // The user's own hidden list. Hiding is a preference about what they see,
      // never a delete: the record stays in state, in programs and in history.
      const hidden = includeHidden ? null : new Set(this.getHiddenExerciseIds());
      // Gender-tagged built-ins (only: "female") are hidden from everyone else,
      // History remains stored independently of discovery visibility.
      const list = mergeExercises(st.exercises || SEED_EXERCISES.slice())
        .filter((e) => e.custom || ownerView || (gender === "female" ? this.isWomenExercise(e) : e.only !== "female"))
        .filter((e) => !hidden || !hidden.has(e.id))
        .map(normalizeExercise);
      exercisesCache = { key, list };
      return list.map((e) => ({ ...e }));
    },

    isWomenExercise(e) {
      return e.only === "female" || Object.entries(PROGRAM_TEMPLATES).filter(([id])=>id==="glutes-tone"||WOMEN_PROGRAMS.some(p=>p.id===id)||CARDIO_PROGRAMS_44.some(p=>p.id===id)).some(([,days])=>days.some(d=>d.exerciseIds.includes(e.id)));
    },

    // A hidden exercise still has a page: programs and running workouts link to it.
    getExerciseById(id) {
      const list = this.getExercises({ includeHidden: true });
      return list.find((e) => e.id === id) || null;
    },

    addExercise({ name, muscle, secondary, sets, reps, mediaUrl, equipment, difficulty, unit, localMedia }) {
      if (typeof name !== "string" || !name.trim()) return null;
      const s = load();
      if (!s.exercises) s.exercises = SEED_EXERCISES.slice();
      const meta = MUSCLE_META[muscle] || MUSCLE_META.chest;
      const ex = {
        id: slugify(name),
        name: name.trim(),
        muscle,
        muscleLabel: meta.label,
        secondary: secondary || "",
        sets: Math.min(LIMITS.exerciseSets, Math.max(1, Math.round(Number(sets)) || 3)),
        reps: Math.min(unit === "sec" ? LIMITS.exerciseReps : 100, Math.max(1, Math.round(Number(reps)) || 10)),
        custom: true,
        mediaUrl: (mediaUrl || "").trim() || null,
        equipment: equipment || "",
        difficulty: difficulty || "",
        unit: unit === "sec" ? "sec" : "reps",
        localMedia: localMedia === "image" || localMedia === "video" ? localMedia : null,
      };
      s.exercises.push(ex);
      // Adding back an exercise they had hidden puts it in view again.
      if (s.hiddenExercises && Array.isArray(s.hiddenExercises.ids) && s.hiddenExercises.ids.includes(ex.id)) {
        s.hiddenExercises = { ids: s.hiddenExercises.ids.filter((x) => x !== ex.id), updatedMs: Date.now() };
      }
      save(s);
      return ex;
    },

    // ===== Favourite exercises (synced, last-write-wins by updatedMs) =====
    getFavoriteIds() {
      const f = load().favorites;
      return f && Array.isArray(f.ids) ? f.ids.slice() : [];
    },
    getFavoritesMeta() {
      const f = load().favorites;
      return { ids: f && Array.isArray(f.ids) ? f.ids.slice() : [], updatedMs: f && Number.isFinite(f.updatedMs) ? f.updatedMs : 0 };
    },
    toggleFavorite(id) {
      if (typeof id !== "string" || !id || id.length > 120) return false;
      const s = load();
      const cur = s.favorites && Array.isArray(s.favorites.ids) ? s.favorites.ids : [];
      const has = cur.includes(id);
      s.favorites = { ids: has ? cur.filter((x) => x !== id) : cur.concat(id).slice(-500), updatedMs: Date.now() };
      save(s);
      return !has;
    },
    // Remote wins only when it is strictly newer than local.
    // hiddenIds travels on the same row, so a newer row carries both lists.
    mergeFavoritesFromRemote(ids, updatedMs, hiddenIds) {
      const s = load();
      const localMs = s.favorites && Number.isFinite(s.favorites.updatedMs) ? s.favorites.updatedMs : 0;
      if (!(updatedMs > localMs)) return false;
      s.favorites = { ids: ids.slice(0, 500), updatedMs };
      // A row written before the hidden list existed has no hidden_ids: keep
      // whatever this device already had instead of wiping it.
      if (Array.isArray(hiddenIds)) s.hiddenExercises = { ids: hiddenIds.slice(0, HIDDEN_LIMIT), updatedMs };
      save(s);
      return true;
    },

    // ===== Hidden exercises (per user, synced on the favourites row) =====
    // "Hidden" means "don't show this in my library". It is not a delete: the
    // exercise stays in state, programs keep working, and «المخفي» restores it.
    // Keep this apart from deletedExerciseIds, which tombstones a removal.
    getHiddenExerciseIds() {
      const h = load().hiddenExercises;
      return h && Array.isArray(h.ids) ? h.ids.slice() : [];
    },
    getHiddenMeta() {
      const h = load().hiddenExercises;
      return { ids: h && Array.isArray(h.ids) ? h.ids.slice() : [], updatedMs: h && Number.isFinite(h.updatedMs) ? h.updatedMs : 0 };
    },
    isExerciseHidden(id) {
      return this.getHiddenExerciseIds().includes(id);
    },
    setExerciseHidden(id, hidden = true) {
      if (typeof id !== "string" || !id || id.length > 120) return false;
      const s = load();
      const cur = s.hiddenExercises && Array.isArray(s.hiddenExercises.ids) ? s.hiddenExercises.ids : [];
      const want = !!hidden;
      if (cur.includes(id) === want) return want;
      s.hiddenExercises = {
        ids: want ? cur.concat(id).slice(-HIDDEN_LIMIT) : cur.filter((x) => x !== id),
        updatedMs: Date.now(),
      };
      if (!save(s)) throw Error("hidden_save_failed");
      return want;
    },
    // The hidden exercises as full records, for the «المخفي» screen.
    getHiddenExercises() {
      const hidden = new Set(this.getHiddenExerciseIds());
      if (!hidden.size) return [];
      return this.getExercises({ includeHidden: true }).filter((e) => hidden.has(e.id));
    },
    restoreAllHiddenExercises() {
      const s = load();
      if (!s.hiddenExercises || !Array.isArray(s.hiddenExercises.ids) || !s.hiddenExercises.ids.length) return 0;
      const count = s.hiddenExercises.ids.length;
      s.hiddenExercises = { ids: [], updatedMs: Date.now() };
      if (!save(s)) throw Error("hidden_save_failed");
      return count;
    },

    // ===== Today's list (device-local) =====
    getTodayKey() { return todayISO(); },
    getTodayPlanIds() {
      const t = load().todayPlan;
      return t && t.date === todayISO() && Array.isArray(t.ids) ? t.ids.slice() : [];
    },
    toggleTodayPlan(id) {
      const s = load();
      const today = todayISO();
      const cur = s.todayPlan && s.todayPlan.date === today && Array.isArray(s.todayPlan.ids) ? s.todayPlan.ids : [];
      const has = cur.includes(id);
      s.todayPlan = { date: today, ids: has ? cur.filter((x) => x !== id) : cur.concat(id) };
      save(s);
      return !has;
    },
    addManyToTodayPlan(ids) {
      const s = load();
      const today = todayISO();
      const cur = s.todayPlan && s.todayPlan.date === today && Array.isArray(s.todayPlan.ids) ? s.todayPlan.ids : [];
      s.todayPlan = { date: today, ids: cur.concat((ids || []).filter((x) => !cur.includes(x))) };
      save(s);
    },
    // ===== Split rotation (device-local) =====
    // Which day of the active program is "today's" workout. The user moves it
    // forward himself ("done"), or marks a rest day. Rest does not skip the
    // planned day: it waits until he trains. Switching programs restarts at day 1.
    // Per-day volume guide for the built-in programs (checked by tests).
    getProgramDayLimits() { return { ...PROGRAM_DAY_LIMITS }; },
    getProgramRotation() {
      const prog = this.getActiveProgram();
      if (!prog) return null;
      const days = this.getProgramDays(prog.id);
      const n = days.length;
      if (!n) return null;
      const r = load().programRotation;
      const same = r && r.programId === prog.id;
      const raw = same && Number.isInteger(r.index) ? r.index : 0;
      const index = ((raw % n) + n) % n;
      const today = todayISO();
      return {
        programId: prog.id,
        index,
        count: n,
        day: days[index],
        restToday: !!(same && r.restDate === today),
        canUndo: !!(same && r.undo && r.undo.date === today),
        doneToday: !!(same && r.doneDate === today),
      };
    },
    setProgramDay(index) {
      const cur = this.getProgramRotation();
      if (!cur || !Number.isInteger(index) || index < 0 || index >= cur.count) return null;
      const s = load();
      const old = s.programRotation && s.programRotation.programId === cur.programId ? s.programRotation : {};
      s.programRotation = { ...old, programId: cur.programId, index, undo: null };
      save(s);
      return this.getProgramRotation();
    },
    finishProgramDay() {
      const cur = this.getProgramRotation();
      if (!cur) return null;
      const s = load();
      const today = todayISO();
      s.programRotation = { programId: cur.programId, index: (cur.index + 1) % cur.count, doneDate: today, restDate: null, undo: { date: today, index: cur.index, restDate: cur.restToday ? today : null, doneDate: cur.doneToday ? today : null } };
      save(s);
      return this.getProgramRotation();
    },
    restProgramDay() {
      const cur = this.getProgramRotation();
      if (!cur) return null;
      const s = load();
      const today = todayISO();
      const old = s.programRotation && s.programRotation.programId === cur.programId ? s.programRotation : {};
      s.programRotation = { programId: cur.programId, index: cur.index, doneDate: old.doneDate || null, restDate: today, undo: { date: today, index: cur.index, restDate: cur.restToday ? today : null, doneDate: old.doneDate || null } };
      save(s);
      return this.getProgramRotation();
    },
    undoProgramDay() {
      const cur = this.getProgramRotation();
      if (!cur || !cur.canUndo) return null;
      const s = load();
      const u = s.programRotation.undo;
      s.programRotation = { programId: cur.programId, index: Number.isInteger(u.index) ? u.index : cur.index, doneDate: u.doneDate || null, restDate: u.restDate || null, undo: null };
      save(s);
      return this.getProgramRotation();
    },
    getExerciseLogs(exerciseId) {
      return (load().exerciseLogs[exerciseId] || []).slice();
    },
    isLoggedToday(exerciseId) {
      const logs = load().exerciseLogs[exerciseId] || [];
      const today = todayISO();
      return logs.some((l) => l.date === today);
    },

    setExerciseLocalMedia(id, kind) {
      const s = load();
      const ex = (s.exercises || []).find((e) => e.id === id && e.custom);
      if (!ex) return;
      ex.localMedia = kind === "image" || kind === "video" ? kind : null;
      save(s);
    },

    deleteExercise(id) {
      const s = load();
      if (!s.exercises) s.exercises = SEED_EXERCISES.slice();
      s.exercises = s.exercises.filter((e) => e.id !== id);
      deleteExerciseMedia(id); // device-local photo/video of a custom exercise, if any
      if (!s.deletedExerciseIds) s.deletedExerciseIds = [];
      if (!s.deletedExerciseIds.includes(id)) s.deletedExerciseIds.push(id);
      // A deleted exercise has nothing left to hide; drop the stale hidden entry.
      if (s.hiddenExercises && Array.isArray(s.hiddenExercises.ids) && s.hiddenExercises.ids.includes(id)) {
        s.hiddenExercises = { ids: s.hiddenExercises.ids.filter((x) => x !== id), updatedMs: Date.now() };
      }
      save(s);
    },

    getMuscleMeta(muscle) {
      return MUSCLE_META[muscle] || MUSCLE_META.chest;
    },

    getAllMuscles() {
      return MUSCLE_META;
    },

    // ===== Settings (units / notifications) =====
    getSettings() {
      return load().settings;
    },

    setUnit(unit) {
      const s = load();
      s.settings.unit = unit === "lb" ? "lb" : "kg";
      save(s);
      return s.settings.unit;
    },

    setNotificationsMaster(enabled){const s=load();s.settings.notificationsMaster=!!enabled;if(!save(s))throw Error("notification_save_failed");return s.settings;},
    setWeeklyReportOn(on){const s=load();s.settings.weeklyReportOn=!!on;if(!save(s))throw Error("notification_save_failed");return s.settings;},
    setInactivityOn(on){const s=load();s.settings.inactivityOn=!!on;if(!save(s))throw Error("notification_save_failed");return s.settings;},
    getReminderPrefs() { return normalizeReminders(load().settings.reminders); },
    setReminderPrefs(patch) {
      const s = load();
      const cur = normalizeReminders(s.settings.reminders);
      for (const k of Object.keys(cur)) if (patch && patch[k]) cur[k] = { ...cur[k], ...patch[k] };
      s.settings.reminders = normalizeReminders(cur);
      if(!save(s))throw Error("notification_save_failed");
      return s.settings.reminders;
    },
    trainedOn(date = todayISO()) { return load().workoutDays.includes(date); },
    setNotifSettings({ enabled, time }) {
      const s = load();
      if (enabled !== undefined) s.settings.notifEnabled = !!enabled;
      if (time!==undefined) {if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)))throw Error("invalid_reminder_time");s.settings.notifTime=time;}
      if(!save(s))throw Error("notification_save_failed");
      return s.settings;
    },

    // ===== Language =====
    getLang() {
      return load().settings.lang || "ar";
    },

    setLang(lang) {
      const s = load();
      s.settings.lang = lang === "en" ? "en" : "ar";
      save(s);
      return s.settings.lang;
    },

    // ===== Developer contact =====
    getDeveloperWhatsAppUrl() {
      const lang = this.getLang();
      const msg = lang === "en"
        ? "Hi! I'm using GYMAK app and I'd like to reach the developer 👋"
        : "السلام عليكم، بستخدم تطبيق GYMAK وحابب أتواصل مع المطور 👋";
      return "https://wa.me/201022390517?text=" + encodeURIComponent(msg);
    },

    // ===== Reminder notification (shared across pages so it stays armed) =====
    _reminderTimerId: null,
    scheduleReminder() {
      if (typeof Notification === "undefined") return;
      if (this._reminderTimerId) { clearTimeout(this._reminderTimerId); this._reminderTimerId = null; }
      const s = load().settings;
      if (s.notificationsMaster===false || !s.notifEnabled || Notification.permission !== "granted") return;
      const [h, m] = (s.notifTime || "19:00").split(":").map(Number);
      const now = new Date();
      let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
      if (next <= now) next.setDate(next.getDate() + 1);
      const delay = next - now;
      const lang = this.getLang();
      this._reminderTimerId = setTimeout(() => {
        const title = lang === "en" ? "GYMAK — workout time 💪" : "GYMAK — وقت التمرين 💪";
        const opts = {
          body: lang === "en" ? "Don't forget to log today's workout." : "متنساش تسجل تمرينك النهاردة.",
          icon: "/icon-192.png",
        };
        // Android Chrome / installed PWA: the Notification constructor throws, so go through the service worker first.
        (async () => {
          try {
            const reg = await navigator.serviceWorker?.getRegistration?.();
            if (reg?.showNotification) { await reg.showNotification(title, opts); return; }
          } catch (e) {}
          try { new Notification(title, opts); } catch (e) {}
        })();
        this.scheduleReminder();
      }, delay);
    },

    // كل الأوزان بتتخزن دايمًا بالكيلوجرام؛ الدوال دي بس للعرض/الإدخال حسب وحدة المستخدم
    toDisplayWeight(kg) {
      if (kg == null) return null;
      const unit = load().settings.unit;
      const v = unit === "lb" ? Number(kg) / KG_PER_LB : Number(kg);
      return Math.round(v * 10) / 10;
    },

    fromDisplayWeight(val) {
      const unit = load().settings.unit;
      const n = Number(val);
      if (isNaN(n)) return n;
      const kg = unit === "lb" ? n * KG_PER_LB : n;
      return Math.round(kg * 100) / 100;
    },

    unitLabel() {
      const lb = load().settings.unit === "lb";
      return isEn() ? (lb ? "lb" : "kg") : (lb ? "رطل" : "كجم");
    },

    formatWeight(kg) {
      if (kg == null) return "—";
      const disp = this.toDisplayWeight(kg);
      return disp.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " " + this.unitLabel();
    },

    // ===== Weight =====
    // Weighing in is not a workout: it must not touch the streak or workout days.
    // weight in kg. bodyFat blank/null = not measured (never copied from an older day).
    saveWeight(weight, bodyFat, date) {
      const w = Number(weight);
      if (!(w >= 20 && w <= 400)) return { ok: false, error: "weight" };
      const hasBf = bodyFat != null && bodyFat !== "";
      const bf = hasBf ? Number(bodyFat) : null;
      if (hasBf && !(bf >= 2 && bf <= 70)) return { ok: false, error: "bodyFat" };
      const s = load();
      const today = todayISO();
      const day = date || today;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) return { ok: false, error: "date" };
      const existingIdx = s.weightLogs.findIndex((x) => x.date === day);
      const prev = existingIdx >= 0 ? { ...s.weightLogs[existingIdx] } : null;
      const entry = { date: day, weight: w, bodyFat: bf };
      if (existingIdx >= 0) s.weightLogs[existingIdx] = entry;
      else s.weightLogs.push(entry);
      s.weightLogs.sort((a, b) => (a.date > b.date ? 1 : -1));
      this._untomb(s, "weight", day);
      save(s);
      return { ok: true, date: day, prev };
    },
    undoSaveWeight(res) {
      if (!res || !res.ok) return false;
      if (res.prev) return this.restore({ kind: "weight-edit", entry: res.prev });
      return !!this.deleteWeightEntry(res.date);
    },
    addWeight(weight, bodyFat) {
      this.saveWeight(weight, bodyFat);
      return load();
    },

    /** Last real body-fat reading and the first day of that value (older builds copied it forward). */
    getLatestBodyFat() {
      const logs = load().weightLogs;
      let i = logs.length - 1;
      while (i >= 0 && logs[i].bodyFat == null) i--;
      if (i < 0) return null;
      const value = logs[i].bodyFat;
      let j = i;
      while (j > 0 && logs[j - 1].bodyFat === value) j--;
      return { value, date: logs[j].date };
    },

    getLatestWeight() {
      const s = load();
      return s.weightLogs.at(-1) || null;
    },

    getWeightDiffVsLastWeek() {
      const s = load();
      const latest = s.weightLogs.at(-1);
      if (!latest) return null;
      const weekAgoTarget = shiftDate(latest.date, -7);
      // find closest log on/before weekAgoTarget
      let ref = null;
      for (const w of s.weightLogs) {
        if (w.date <= weekAgoTarget) ref = w;
      }
      if (!ref) ref = s.weightLogs[0];
      if (ref === latest) return null;
      return { diff: +(latest.weight - ref.weight).toFixed(1), from: ref.weight, to: latest.weight, span: daysBetween(ref.date, latest.date) };
    },

    // ===== Exercises =====
    logSet(exerciseId, weight, sets, reps, effort = null, sessionUpdate = null) {
      {
        const w0 = Number(weight), s0 = Number(sets), r0 = Number(reps);
        if (!Number.isFinite(w0) || w0 < 0 || w0 > LIMITS.logWeight || !Number.isInteger(s0) || s0 < 1 || s0 > LIMITS.logSets || !Number.isInteger(r0) || r0 < 1 || r0 > LIMITS.logReps) throw Error("بيانات المجموعة مش صحيحة: الوزن من 0 لـ 2000، المجموعات من 1 لـ 100، التكرارات من 1 لـ 10000.");
      }
      if(effort !== null && (!Number.isInteger(effort) || effort<0 || effort>5 || Number(sets)!==1))throw Error("تقييم المجهود لمجموعة واحدة، من 0 لحد 5.");
      const s = load();
      let sessionNext=null;
      if(sessionUpdate){
        if(Number(sets)!==1 || !s.workoutSession || s.workoutSession.id!==sessionUpdate.sessionId || s.workoutSession.owner!==localStorage.getItem('gymak_local_data_owner_v1'))throw Error('workout_session_changed');
        const result=nextWorkoutSet(s.workoutSession,{...sessionUpdate,exerciseId,weight:Number(weight),reps:Number(reps),rir:effort});
        if(result.duplicate)return s;
        sessionNext=result.session;
      }
      const today = todayISO();
      const levelBefore = s.profile.level;
      const streakBefore = this.getStreak();
      let newPr = null;
      const w = Number(weight);
      const prevLogs = s.exerciseLogs[exerciseId] || [];
      const prevMax = prevLogs.reduce((m, l) => Math.max(m, l.weight), 0);
      if (!s.exerciseLogs[exerciseId]) s.exerciseLogs[exerciseId] = [];
      const awarded = this._awardDailyXP(s, today);
      s.exerciseLogs[exerciseId].push({ id:crypto.randomUUID(), date: today, weight: w, sets: Number(sets), reps: Number(reps), at: nextLogStamp(), ...(effort !== null ? {rir:effort} : {}), ...(awarded ? { xp: true } : {}) });
      if (w > prevMax && prevLogs.length > 0) {
        const ex = (s.exercises || []).find((e) => e.id === exerciseId);
        s.prHistory.unshift({
          exerciseId, exerciseName: ex ? ex.name : exerciseId,
          weight: w, prevWeight: prevMax, date: today,
        });
        newPr = s.prHistory[0];
        s.prHistory = s.prHistory.slice(0, 30);
      }
      this._markWorkoutDay(s, today);
      if(sessionNext)s.workoutSession=sessionNext;
      if(!save(s))throw Error('workout_save_failed');
      const streakAfter = this.getStreak();
      const moments = momentsFor({
        levelUp: s.profile.level > levelBefore, level: s.profile.level,
        streak: streakAfter > streakBefore ? streakAfter : 0, pr: newPr,
        unit: this.unitLabel(), conv: (x) => this.toDisplayWeight(x),
      });
      moments.forEach((m) => celebrate(m));
      return s;
    },

    getWorkoutSession(){
      const session=load().workoutSession;
      return session && session.owner===localStorage.getItem('gymak_local_data_owner_v1') ? JSON.parse(JSON.stringify(session)) : null;
    },
    startWorkoutSession(title,exercises){
      const owner=localStorage.getItem('gymak_local_data_owner_v1');
      if(!owner)throw Error('sign_in_required');
      const s=load();
      if(s.workoutSession?.status==='active')throw Error('workout_already_active');
      const allowed=new Map(this.getExercises({includeHidden:true}).map(e=>[e.id,e]));
      // The day the person tapped is the plan: keep its sets and reps
      // (a program day's own numbers, or a deload week's lighter ones)
      // and only fall back to the library default when it has none.
      const selected=exercises.map(e=>{const base=allowed.get(e.id);if(!base)return null;
        const sets=Number.isFinite(Number(e.sets))&&Number(e.sets)>0?Number(e.sets):base.sets;
        const reps=Number.isFinite(Number(e.reps))&&Number(e.reps)>0?Number(e.reps):base.reps;
        return {...base,sets,reps,unit:e.unit||base.unit};}).filter(Boolean);
      s.workoutSession=createWorkoutSession({id:crypto.randomUUID(),owner,title,exercises:selected});
      if(!save(s))throw Error('workout_save_failed');
      return this.getWorkoutSession();
    },
    selectWorkoutExercise(sessionId,index){
      const current=this.getWorkoutSession();if(!current||current.id!==sessionId||current.status!=='active')throw Error('workout_session_changed');
      const next=selectWorkoutExerciseModel(current,index);
      if(next===current)return current;
      const s=load();s.workoutSession=next;
      if(!save(s))throw Error('workout_save_failed');return this.getWorkoutSession();
    },
    swapWorkoutExercise(sessionId,index,exerciseId){
      const current=this.getWorkoutSession();if(!current||current.id!==sessionId||current.status!=='active')throw Error('workout_session_changed');
      const allowed=new Map(this.getExercises({includeHidden:true}).map(e=>[e.id,e]));
      const replacement=allowed.get(exerciseId);
      if(!replacement)throw Error('workout_exercise_unknown');
      const next=swapWorkoutExerciseModel(current,index,replacement);
      if(next===current)return current;
      const s=load();s.workoutSession=next;
      if(!save(s))throw Error('workout_save_failed');return this.getWorkoutSession();
    },
    logWorkoutSet(sessionId,exerciseId,requestId,weight,reps,rir=null){
      this.logSet(exerciseId,weight,1,reps,rir,{sessionId,requestId});
      return this.getWorkoutSession();
    },
    finishWorkoutSession(id){
      const current=this.getWorkoutSession();if(!current||current.id!==id)throw Error('workout_session_changed');
      const s=load();s.workoutSession=finishWorkoutSession(current);
      if(!save(s))throw Error('workout_save_failed');return this.getWorkoutSession();
    },

    restoreWorkoutRevision(owner,payload){
      if(localStorage.getItem('gymak_local_data_owner_v1')!==owner)throw Error('session_changed');
      const session=payload?.session;
      if(!session||session.owner!==owner||session.schema!==1||!['active','completed'].includes(session.status)||!Array.isArray(session.exercises)||!session.exercises.length||session.exercises.length>40||!Number.isInteger(session.cursor)||session.cursor<0||session.cursor>=session.exercises.length||session.exercises.some(e=>!e||typeof e.id!=='string'||!Number.isInteger(e.sets)||e.sets<1||e.sets>20||!Array.isArray(e.completed)||e.completed.length>e.sets))throw Error('invalid_workout_revision');
      if(typeof session.id!=='string'||typeof session.title!=='string'||!Number.isFinite(session.startedAt)||!Number.isFinite(session.updatedAt)||!Number.isFinite(session.restUntil??0)||new Set(session.exercises.map(e=>e.id)).size!==session.exercises.length||session.exercises.some(e=>typeof e.name!=='string'||!Number.isInteger(e.reps)||e.reps<1||e.reps>maxRepsFor(e.unit)||e.completed.some(c=>!c||typeof c.requestId!=='string'||c.exerciseId!==e.id||!Number.isFinite(c.at)||!Number.isFinite(c.weight)||c.weight<0||c.weight>1500||!Number.isInteger(c.reps)||c.reps<1||c.reps>maxRepsFor(e.unit)||(c.rir!==null&&(!Number.isInteger(c.rir)||c.rir<0||c.rir>5)))))throw Error('invalid_workout_revision');
      const current=this.getWorkoutSession();if(current?.status==='active'&&JSON.stringify(current)!==JSON.stringify(session))throw Error('active_workout_preserved');
      const s=JSON.parse(JSON.stringify(load()));if(!payload.logs||typeof payload.logs!=='object'||Array.isArray(payload.logs))throw Error('invalid_workout_revision');
      for(const [id,logs] of Object.entries(payload.logs)){
       if(!Array.isArray(logs)||logs.some(l=>!l||!validLogId(l.id)||typeof l.date!=='string'||!Number.isFinite(l.weight)||!Number.isInteger(l.reps)||l.reps<1||!Number.isInteger(l.sets)||l.sets<1))throw Error('invalid_workout_revision');
       const have=new Set((s.exerciseLogs[id]||[]).map(l=>l.id));s.exerciseLogs[id]??=[];for(const log of logs)if(!have.has(log.id)){s.exerciseLogs[id].push({...log});have.add(log.id);this._markWorkoutDay(s,log.date);}
      }
      s.workoutSession=JSON.parse(JSON.stringify(session));if(!save(s))throw Error('workout_save_failed');
    },

    cancelEmptyWorkoutSession(id){
      const current=this.getWorkoutSession();if(!current||current.id!==id||current.status!=='active')throw Error('workout_session_changed');
      if(current.exercises.some(e=>e.completed.length))throw Error('workout_has_sets');
      const s=load();s.workoutSession=null;if(!save(s))throw Error('workout_save_failed');
    },

    // XP: +25 per logged exercise, at most XP_DAILY_CAP awards a day.
    _awardDailyXP(s, today) {
      const day = s.profile.xpDay && s.profile.xpDay.date === today ? s.profile.xpDay : { date: today, n: 0 };
      if (day.n >= XP_DAILY_CAP) { s.profile.xpDay = day; return false; }
      day.n += 1; s.profile.xpDay = day;
      this._addXP(s, 25);
      return true;
    },
    // Referral rewards and other one-off bonuses land here, through the same
    // level maths as exercise XP. Returns the new profile.
    addBonusXP(delta) {
      const n = Math.floor(Number(delta));
      if (!Number.isFinite(n) || n <= 0 || n > 5000) return this.getProfile();
      const s = load();
      this._addXP(s, n);
      if (!save(s)) throw Error('workout_save_failed');
      return this.getProfile();
    },
    _addXP(s, delta) {
      const p = s.profile;
      p.xp += delta;
      while (p.xp >= p.xpNext) { p.xp -= p.xpNext; p.level += 1; p.xpNext = Math.round(p.xpNext * 1.15); }
      while (p.xp < 0 && p.level > 1) { p.xpNext = Math.max(500, Math.round(p.xpNext / 1.15)); p.level -= 1; p.xp += p.xpNext; }
      if (p.xp < 0) p.xp = 0;
    },

    getLastExerciseLog(exerciseId) {
      const s = load();
      const logs = s.exerciseLogs[exerciseId];
      if (!logs || !logs.length) return null;
      return logs.at(-1);
    },

    getPreviousBest(exerciseId) {
      const s = load();
      const logs = s.exerciseLogs[exerciseId] || [];
      if (logs.length < 2) return null;
      return logs[logs.length - 2];
    },

    // ===== Streak =====
    _markWorkoutDay(s, dateISO) {
      if (!s.workoutDays.includes(dateISO)) {
        s.workoutDays.push(dateISO);
        s.workoutDays.sort();
      }
      // recompute current streak against this updated set and persist the best
      const set = new Set(s.workoutDays);
      let streak = 0;
      let cursor = todayISO();
      if (!set.has(cursor)) cursor = shiftDate(cursor, -1);
      while (set.has(cursor)) { streak++; cursor = shiftDate(cursor, -1); }
      s.bestStreak = Math.max(s.bestStreak || 0, streak);
    },

    getStreak() {
      const s = load();
      const set = new Set(s.workoutDays);
      let streak = 0;
      let cursor = todayISO();
      // if today not logged yet, streak counts up to yesterday still (don't break it)
      if (!set.has(cursor)) cursor = shiftDate(cursor, -1);
      const cheat = new Set(s.cheatDays || []);
      // a cheat/rest day bridges the streak: it neither counts nor breaks it
      while (set.has(cursor) || cheat.has(cursor)) {
        if (set.has(cursor)) streak++;
        cursor = shiftDate(cursor, -1);
      }
      return streak;
    },

    getBestStreak() {
      const s = load();
      const current = this.getStreak();
      return Math.max(s.bestStreak || 0, current);
    },

    getLast7DaysStatus() {
      const s = load();
      const set = new Set(s.workoutDays);
      const today = todayISO();
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = shiftDate(today, -i);
        out.push({ date: d, done: set.has(d) });
      }
      return out;
    },

    // ===== Profile / XP =====
    getProfile() {
      return load().profile;
    },

    setProfileName(name) {
      const s = load();
      s.profile.name = (name || "").trim().slice(0, 40);
      save(s);
      return s.profile;
    },

    setUsername(username) {
      const s = load();
      const clean = (username || "").trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, "");
      s.profile.username = clean.slice(0, 30);
      save(s);
      return s.profile;
    },

    setBio(bio) {
      const s = load();
      s.profile.bio = (bio || "").trim().slice(0, 150);
      save(s);
      return s.profile;
    },

    setAvatar(dataUrl) {
      const s = load();
      const prev = s.profile.avatar;
      s.profile.avatar = dataUrl || null;
      const ok = save(s);
      if (!ok) s.profile.avatar = prev;
      return { ok, profile: s.profile };
    },

    setCover(dataUrl) {
      const s = load();
      const prev = { cover: s.profile.cover, coverGradient: s.profile.coverGradient };
      s.profile.cover = dataUrl || null;
      if (dataUrl) s.profile.coverGradient = null;
      const ok = save(s);
      if (!ok) { s.profile.cover = prev.cover; s.profile.coverGradient = prev.coverGradient; }
      return { ok, profile: s.profile };
    },

    setCoverGradient(gradientId) {
      const s = load();
      s.profile.coverGradient = gradientId || null;
      s.profile.cover = null;
      save(s);
      return s.profile;
    },

    getRamadan() { return !!load().profile.ramadan; },
    setRamadan(on) { const s = load(); s.profile.ramadan = !!on; save(s); return s.profile.ramadan; },
    setGender(g) {
      const s = load();
      s.profile.gender = (g === "male" || g === "female") ? g : null;
      save(s);
      return s.profile;
    },

    // ===== Recommended program from the goal, then gender (personalization hint, not a rule) =====
    getRecommendedProgramId() {
      const s = load();
      const mode = this.getGoalMode();
      // The goal comes first for everyone: cutting points at the cut program, and
      // a man cutting at home was being sent to Push Pull Legs because of gender.
      // Women only see women's programs (getPrograms), so the cut/recomp picks must come from that set.
      if (s.profile.gender === "female") {
        if (mode === "cut") return "w-tone-body";
        if (mode === "recomp") return "w-gym-beginner-3";
      }
      if (mode === "cut") return "fat-loss";
      if (mode === "recomp") return "full-body";
      if (s.profile.gender === "female") {
        if (mode === "glutes") return "w-gym-glutes";
        if (mode === "tone") return "w-tone-body";
        return "glutes-tone";
      }
      if (s.profile.gender === "male") return "push-pull-legs";
      return null;
    },

    setHeight(cm) {
      const s = load();
      const n = Number(cm);
      if (cm && !(n >= 100 && n <= 250)) return s.profile;
      s.profile.heightCm = cm ? n : null;
      save(s);
      return s.profile;
    },

    getBMI() {
      const s = load();
      const h = s.profile.heightCm;
      const latest = s.weightLogs.at(-1);
      if (!h || !latest) return null;
      const m = h / 100;
      return +(latest.weight / (m * m)).toFixed(1);
    },

    getGoalWeight() {
      return load().goalWeight;
    },

    getGoalDeadline() {
      return load().goalDeadline || null;
    },

    setGoalDeadline(iso) {
      const s = load();
      s.goalDeadline = iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : null;
      save(s);
      return s.goalDeadline;
    },

    setGoalWeight(kg) {
      const s = load();
      const n = Number(kg);
      if (kg && !(n >= 30 && n <= 300)) return s.goalWeight;
      s.goalWeight = kg ? n : null;
      save(s);
      return s.goalWeight;
    },

    // ===== Food / calorie tracking =====
    parseFood(text) {
      return parseFoodText(text);
    },
    foodDisplayName,
    foodSource,

    logFoodEntries(items) {
      if (!items || !items.length) return null;
      const s = load();
      const date = todayISO();
      const totals = items.reduce((acc, it) => {
        acc.kcal += it.kcal; acc.protein += it.protein; acc.carbs += it.carbs; acc.fat += it.fat;
        return acc;
      }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
      let dayEntry = s.foodLog.find((f) => f.date === date);
      if (!dayEntry) {
        dayEntry = { date, items: [], totalKcal: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };
        s.foodLog.push(dayEntry);
      }
      dayEntry.items.push(...items);
      dayEntry.totalKcal += totals.kcal;
      dayEntry.totalProtein = Math.round((dayEntry.totalProtein + totals.protein) * 10) / 10;
      dayEntry.totalCarbs = Math.round((dayEntry.totalCarbs + totals.carbs) * 10) / 10;
      dayEntry.totalFat = Math.round((dayEntry.totalFat + totals.fat) * 10) / 10;
      // Nothing is reported as logged unless the write actually landed: the
      // caller keeps the user's text and says the save failed instead.
      if (!save(s)) return null;
      return dayEntry;
    },

    isCheatDay(date = todayISO()) { return load().cheatDays.includes(date); },
    getCheatDays() { return load().cheatDays || []; },
    // One free day per rolling 7 days. Returns { ok, on, reason? }.
    setCheatDay(date, on) {
      const s = load();
      const has = s.cheatDays.includes(date);
      if (!on) { if (has) { s.cheatDays = s.cheatDays.filter((d) => d !== date); save(s); } return { ok: true, on: false }; }
      if (has) return { ok: true, on: true };
      const near = s.cheatDays.some((d) => Math.abs((new Date(d) - new Date(date)) / 86400000) < 7);
      if (near) return { ok: false, on: false, reason: "limit" };
      s.cheatDays.push(date); s.cheatDays.sort();
      save(s);
      return { ok: true, on: true };
    },
    getSavedMeals() { return load().savedMeals.slice(); },
    saveMeal(name, items) {
      const nm = String(name || "").trim().slice(0, 40);
      if (!nm || !Array.isArray(items) || !items.length) return null;
      const s = load();
      if (s.savedMeals.length >= 30) return null;
      const meal = { id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: nm, items: items.map((it) => ({ name: String(it.name), grams: Number(it.grams) || 0, kcal: Number(it.kcal) || 0, protein: Number(it.protein) || 0, carbs: Number(it.carbs) || 0, fat: Number(it.fat) || 0 })) };
      s.savedMeals.push(meal);
      if (!save(s)) return null;
      return meal;
    },
    deleteSavedMeal(id) {
      const s = load();
      const i = s.savedMeals.findIndex((m) => m.id === id);
      if (i < 0) return null;
      const [gone] = s.savedMeals.splice(i, 1);
      save(s);
      return gone;
    },
    logSavedMeal(id) {
      const m = load().savedMeals.find((x) => x.id === id);
      if (!m) return null;
      return this.logFoodEntries(m.items.map((it) => ({ ...it })));
    },

    getFoodLogs() { return JSON.parse(JSON.stringify(load().foodLog || [])); },

    getTodayFoodLog() {
      const s = load();
      return s.foodLog.find((f) => f.date === todayISO()) || { date: todayISO(), items: [], totalKcal: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };
    },

    getDailyCalorieTarget() {
      const planned = guidedTargetFor(getActiveOwner());
      if (planned) return planned; // saved diet-wizard plan wins: one number everywhere
      const s = load();
      const latest = s.weightLogs.at(-1);
      if (!latest) return null;
      const perKgFactor = kcalPerKg(s.profile.gender);
      let base = latest.weight * perKgFactor;
      const mode = this.getGoalMode();
      const goal = s.goalWeight;
      if (mode && GOAL_MODES[mode]) base += GOAL_MODES[mode].kcal;
      else if (goal != null) {
        if (goal < latest.weight - 1) base -= 400; // cutting
        else if (goal > latest.weight + 1) base += 300; // bulking
      }
      // Never show a target under the safety floor (1,200 women / 1,500 men), see goalModes.js.
      return applyCalorieFloor(base, s.profile.gender);
    },

    getGoalModes() {
      const g = load().profile.gender;
      return Object.fromEntries(Object.entries(GOAL_MODES).filter(([, v]) => !v.only || ownerView || v.only === g));
    },
    getGoalMode() { const p = load().profile; const m = p.goalMode; return m && GOAL_MODES[m] && (!GOAL_MODES[m].only || ownerView || GOAL_MODES[m].only === p.gender) ? m : null; },
    setGoalMode(m) {
      const s = load();
      if (m && !GOAL_MODES[m]) return s.profile.goalMode || null;
      s.profile.goalMode = m || null;
      save(s);
      return s.profile.goalMode;
    },
    getProteinTarget() {
      const s = load();
      const latest = s.weightLogs.at(-1);
      if (!latest) return null;
      const m = s.profile.goalMode;
      const gm = this.getGoalMode();
      const perKg = gm ? GOAL_MODES[gm].protein : 1.8;
      return Math.round(latest.weight * perKg);
    },

    // ===== Weight diff over an arbitrary window =====
    getWeightDiffOverDays(days) {
      const s = load();
      const latest = s.weightLogs.at(-1);
      if (!latest) return null;
      const target = shiftDate(latest.date, -days);
      let ref = null;
      for (const w of s.weightLogs) { if (w.date <= target) ref = w; }
      if (!ref) ref = s.weightLogs[0];
      if (ref === latest) return null;
      return { diff: +(latest.weight - ref.weight).toFixed(1), from: ref.weight, to: latest.weight, span: daysBetween(ref.date, latest.date) };
    },

    getWeightHistory(limit = 12) {
      const s = load();
      return s.weightLogs.slice(-limit);
    },

    // ===== PRs =====
    getRecentPRs(limit = 5) {
      const s = load();
      const timed = this._timedChecker(s);
      return s.prHistory
        .filter((p) => p.weight > 0 && !timed(p.exerciseId))
        .slice(0, limit)
        .map((p) => ({ ...p, exerciseName: normalizeExercise({ id: p.exerciseId, name: p.exerciseName }).name }));
    },

    // Heaviest weight per exercise (all time), newest record first.
    getPersonalRecords() {
      const s = load();
      const timed = this._timedChecker(s);
      return personalRecords(s.exerciseLogs, (id) => {
        const ex = (s.exercises || []).find((e) => e.id === id);
        return normalizeExercise({ id, name: ex ? ex.name : id }).name;
      }, timed);
    },

    getWorkoutDays() {
      return load().workoutDays.slice();
    },

    getTotalWorkoutDays() {
      return load().workoutDays.length;
    },

    // ===== Tonnage & activity within a window =====
    getTonnage(days = null) {
      const s = load();
      const cutoff = days != null ? windowStart(todayISO(), days) : null;
      const timed = this._timedChecker(s);
      let total = 0;
      Object.entries(s.exerciseLogs).forEach(([id, logs]) => {
        if (timed(id)) return;
        logs.forEach((l) => {
          if (!cutoff || l.date >= cutoff) total += l.weight * l.sets * l.reps;
        });
      });
      return total;
    },

    // Actual logged single-set weight, not tonnage, e1RM or body weight.
    getPeakWeight(days = null) {
      const s = load(), today = todayISO();
      const cutoff = days != null ? windowStart(today, days) : null;
      const timed = this._timedChecker(s);
      let peak = null;
      for (const [id, logs] of Object.entries(s.exerciseLogs)) {
        if (timed(id)) continue;
        for (const l of logs) {
          const w = Number(l.weight);
          if (l.weight == null || l.weight === "" || !Number.isFinite(w) || w < 0 || !(Number(l.reps) > 0) || !(Number(l.sets) > 0)) continue;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(l.date || "") || l.date > today || (cutoff && l.date < cutoff)) continue;
          peak = peak == null ? w : Math.max(peak, w);
        }
      }
      return peak;
    },

    _timedChecker(s) {
      const byId = new Map((s.exercises || []).map((e) => [e.id, e]));
      return (id) => normalizeExercise(byId.get(id) || { id }).unit === "sec";
    },

    // Real number of sets (each log entry holds `sets`), window includes today.
    getSetsInRange(days) {
      const s = load();
      const cutoff = windowStart(todayISO(), days);
      let count = 0;
      Object.values(s.exerciseLogs).forEach((logs) => {
        logs.forEach((l) => { if (l.date >= cutoff) count += Math.max(1, Number(l.sets) || 1); });
      });
      return count;
    },

    // Calories logged inside the window (today included).
    getKcalInRange(days) {
      const s = load();
      const cutoff = windowStart(todayISO(), days);
      return s.foodLog.reduce((sum, d) => (d.date >= cutoff ? sum + (Number(d.totalKcal) || 0) : sum), 0);
    },

    getWorkoutDaysInRange(days) {
      const s = load();
      const cutoff = windowStart(todayISO(), days);
      return s.workoutDays.filter((d) => d >= cutoff).length;
    },

    getLast28DaysDone() {
      const cutoff = windowStart(todayISO(), 28);
      return load().workoutDays.filter((d) => d >= cutoff);
    },

    getPRCountInRange(days) {
      const cutoff = windowStart(todayISO(), days);
      return this.getRecentPRs(100000).filter((p) => p.date >= cutoff).length;
    },

    // Weight entries inside the window (null when days is not given -> last 12).
    getWeightHistoryInRange(days) {
      const cutoff = windowStart(todayISO(), days);
      return load().weightLogs.filter((w) => w.date >= cutoff);
    },

    // Sets per muscle group inside the window, biggest first.
    getMuscleSetsInRange(days, offsetDays = 0) {
      const s = load();
      const end = shiftISO(todayISO(), -offsetDays);
      const cutoff = windowStart(end, days);
      const byId = new Map((s.exercises || []).map((e) => [e.id, e]));
      const totals = new Map();
      Object.entries(s.exerciseLogs).forEach(([id, logs]) => {
        const ex = normalizeExercise(byId.get(id) || { id });
        const label = ex.muscleLabel || ex.muscle;
        if (!label) return;
        logs.forEach((l) => {
          if (l.date >= cutoff && l.date <= end) totals.set(label, (totals.get(label) || 0) + Math.max(1, Number(l.sets) || 1));
        });
      });
      return [...totals.entries()].map(([label, sets]) => ({ label, sets })).sort((a, b) => b.sets - a.sets);
    },

    // Same aggregation as getMuscleSetsInRange but keyed by the stable muscle
    // key (chest/back/shoulders/arms/legs/core) for the body heatmap.
    getMuscleKeySetsInRange(days, offsetDays = 0) {
      const s = load();
      const end = shiftISO(todayISO(), -offsetDays);
      const cutoff = windowStart(end, days);
      const byId = new Map((s.exercises || []).map((e) => [e.id, e]));
      const totals = new Map();
      Object.entries(s.exerciseLogs).forEach(([id, logs]) => {
        const ex = byId.get(id);
        const key = ex && ex.muscle;
        if (!key) return;
        logs.forEach((l) => {
          if (l.date >= cutoff && l.date <= end) totals.set(key, (totals.get(key) || 0) + Math.max(1, Number(l.sets) || 1));
        });
      });
      return Object.fromEntries(totals);
    },

    // ===== Strength progress: best weight on the first day vs best weight ever =====
    // Needs two logged days at least a week apart; weightless and timed
    // exercises are skipped. A deload never shows as a loss.
    getStrengthProgress(limit = 3) {
      const s = load();
      const timed = this._timedChecker(s);
      const rows = [];
      Object.keys(s.exerciseLogs).forEach((exerciseId) => {
        const logs = (s.exerciseLogs[exerciseId] || []).filter((l) => l.weight > 0);
        if (logs.length < 2 || timed(exerciseId)) return;
        const firstDate = logs[0].date;
        const lastDate = logs.at(-1).date;
        if (daysBetween(firstDate, lastDate) < 7) return;
        const from = Math.max(...logs.filter((l) => l.date === firstDate).map((l) => l.weight));
        const bestLog = logs.reduce((b, l) => (l.weight > b.weight ? l : b), logs[0]);
        const to = bestLog.weight;
        if (from <= 0) return;
        const ex = (s.exercises || []).find((e) => e.id === exerciseId);
        const name = ex ? normalizeExercise(ex).name : exerciseId;
        const e1rm = Math.round(to * (1 + (Number(bestLog.reps) || 1) / 30));
        rows.push({ exerciseId, name, from, to, e1rm, pct: Math.round(((to - from) / from) * 100) });
      });
      rows.sort((a, b) => b.pct - a.pct);
      return rows.slice(0, limit);
    },

    // ===== Programs =====
    getPrograms() {
      const g = load().profile.gender;
      const built = PROGRAMS.filter((p) => ownerView || (g === "female" ? (p.only === "female" || p.only === "both") : (p.only !== "female")));
      const own = (load().customPrograms || []).map(customProgramRecord);
      return [...built, ...own];
    },

    setOwnerView(on) {
      const v = !!on;
      if (v === ownerView) return;
      ownerView = v;
      changeListeners.forEach((fn) => { try { fn(cachedState); } catch (e) { console.error("gymak store change listener failed", e); } });
    },

    isOwnerView() { return ownerView; },

    // True when gender-tagged women content should show (female user or owner).
    canSeeWomenContent() { return ownerView || load().profile.gender === "female"; },

    // Every program regardless of gender (coach tools, name lookups).
    getAllPrograms() {
      return PROGRAMS;
    },

    // Days for a program id: the user's own program first, then the built-in template.
    programTemplate(id) {
      // Adapting a template walks every slot against the visible library, and the
      // program screens resolve the same few templates repeatedly. Cached per state
      // version (any save or reload makes it miss once), same as getProgramDays.
      const tKey = `${stateVersion}|${id}`;
      const tCached = programTemplateCache.get(tKey);
      if (tCached) return copyTemplate(tCached);
      const built = this.buildTemplate(id);
      programTemplateCache.set(tKey, built);
      return copyTemplate(built);
    },

    buildTemplate(id) {
      const custom = (load().customPrograms || []).find((p) => p.id === id);
      if (custom) return (custom.days || []).map((d) => ({ title: d.title, exerciseIds: (d.exerciseIds || []).slice(), plan: { ...(d.plan || {}) } }));
      const base = PROGRAM_TEMPLATES[id] || [];
      const equipment = this.getEquipment();
      // No equipment picked yet: the template is returned untouched, so nothing
      // changes for anyone who has not set this up.
      if (!equipment || !base.length) return base;
      // The pool is exactly what this user can see: their library plus custom moves,
      // with gender-tagged content filtered the same way the rest of the app filters
      // it. Using the visible list also keeps the answer stable, because applying a
      // program only ever adds exercises that were already visible.
      const all = this.getExercises({includeHidden:true});
      return base.map((day) => adaptDay(day, all, equipment));
    },

    // What the gym has, for building the ready-made programs. Device-local like the
    // deload window: a preference, not a record, and nothing here is uploaded.
    getEquipment() {
      const v = load().settings.equipment;
      return Array.isArray(v) ? v.slice() : null;
    },

    setEquipment(list) {
      const s = load();
      s.settings.equipment = normalizeEquipment(list);
      if (!save(s)) throw Error("equipment_save_failed");
      // The active program's days change with the equipment, so make sure the
      // exercises it now calls for exist in the library, the same way applying a
      // program does. Custom programs are never touched.
      const activeId = load().activeProgramId;
      const builtIn = activeId && PROGRAM_TEMPLATES[activeId];
      if (builtIn) { try { this.applyProgram(activeId); } catch (e) { /* the days still render from the template */ } }
      return this.getEquipment();
    },

    getCustomPrograms() { return JSON.parse(JSON.stringify(load().customPrograms || [])); },

    // Build your own program. The limits (10 programs, 7 days, 15 exercises a
    // day) are app defaults to keep the screen and the backup small, not
    // training advice.
    saveCustomProgram({ id = null, name, days } = {}) {
      const s = load();
      const nm = String(name || "").trim().slice(0, 40);
      if (!nm) throw Error("اسم البرنامج مطلوب.");
      if (!Array.isArray(days) || !days.length) throw Error("ضيف يوم تمرين واحد على الأقل.");
      if (days.length > 7) throw Error("الحد 7 أيام في البرنامج.");
      const known = new Set(s.exercises.map((e) => e.id));
      const clean = days.map((d, i) => {
        const title = String(d?.title || "").trim().slice(0, 40) || `يوم ${i + 1}`;
        const ids = (Array.isArray(d?.exerciseIds) ? d.exerciseIds : []).filter((eid) => known.has(eid));
        if (!ids.length) throw Error("كل يوم لازم يكون فيه تمرين واحد على الأقل.");
        if (ids.length > 15) throw Error("الحد 15 تمرين في اليوم.");
        const plan = {};
        for (const eid of ids) {
          const p = d?.plan?.[eid];
          if (p && Number.isFinite(Number(p.sets)) && Number.isFinite(Number(p.reps))) {
            // Timed exercises keep their duration in seconds, so their ceiling is not 100 reps.
            const timed = (s.exercises.find((e) => e.id === eid) || {}).unit === "sec";
            plan[eid] = { sets: Math.max(1, Math.min(20, Math.round(Number(p.sets)))), reps: Math.max(1, Math.min(timed ? 7200 : 100, Math.round(Number(p.reps)))) };
          }
        }
        return { title, exerciseIds: ids, plan };
      });
      s.customPrograms = s.customPrograms || [];
      const existing = id ? s.customPrograms.find((p) => p.id === id) : null;
      if (!existing && s.customPrograms.length >= 10) throw Error("الحد 10 برامج خاصة.");
      // An id that is not in the list yet is honoured, so a program that came
      // from somewhere else (a coach's assignment) keeps the id the rest of the
      // app already points at. Taken and built-in ids are never reused.
      const wanted = id && /^[A-Za-z0-9_-]{1,64}$/.test(String(id)) ? String(id) : null;
      const taken = wanted ? s.customPrograms.some((p) => p.id === wanted) || PROGRAMS.some((p) => p.id === wanted) : true;
      const newId = existing ? existing.id : (wanted && !taken ? wanted : `custom-${crypto.randomUUID()}`);
      const rec = { id: newId, name: nm, days: clean };
      s.customPrograms = existing ? s.customPrograms.map((p) => (p.id === existing.id ? rec : p)) : [...s.customPrograms, rec];
      save(s);
      return customProgramRecord(rec);
    },

    deleteCustomProgram(id) {
      const s = load();
      if (!(s.customPrograms || []).some((p) => p.id === id)) return false;
      s.customPrograms = s.customPrograms.filter((p) => p.id !== id);
      if (s.activeProgramId === id) s.activeProgramId = null;
      save(s);
      return true;
    },

    getActiveProgram() {
      const s = load();
      if (!s.activeProgramId) return null;
      return this.getPrograms().find((p) => p.id === s.activeProgramId) || null;
    },

    // Resolves a program's day-by-day template into real exercise records
    // (name, muscle, sets, reps, equipment...) so the UI can render a ready
    // "start training now" schedule instead of just category labels.
    // Exercises the user has deliberately deleted are respected here too —
    // they won't reappear just because a program template references them.
    getProgramDays(id) {
      if (!this.getPrograms().some((p) => p.id === id)) return [];
      // Same idea as getExercises: resolving a template into real exercise records is
      // ~5ms and the program screens ask for it repeatedly. Cached per state version,
      // and the deload window is part of the key because it ends on its own.
      const s = load();
      const cacheKey = `${stateVersion}|${id}|${s.settings.deload ? JSON.stringify(s.settings.deload) : ""}`;
      const cached = programDaysCache.get(cacheKey);
      if (cached) return cached.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e })) }));
      const byId = new Map(s.exercises.map((e) => [e.id, e]));
      const tombstoned = new Set(s.deletedExerciseIds || []);
      const template = this.programTemplate(id);
      // During an offered deload week the plan itself is lighter: same
      // exercises, about 40% fewer sets. The window ends on its own, and the
      // day objects carry the flag so the UI can label it.
      const deload = activeDeload(s.settings.deload);
      const days = template.map((day) => {
        const stuck = new Set(day.missing || []);
        const exercises = day.exerciseIds
          .filter((eid) => !tombstoned.has(eid))
          .map((eid) => byId.get(eid) || SEED_EXERCISES.find((e) => e.id === eid))
          .filter(Boolean)
          .map(normalizeExercise)
          .map((e) => (day.plan && day.plan[e.id] ? { ...e, ...day.plan[e.id] } : e))
          .map((e) => (stuck.has(e.id) ? { ...e, needsEquipment: true } : e));
        if (!deload) return { title: day.title, exercises };
        return { title: day.title, deload: deloadVolume(exercises), exercises: deloadExercises(exercises) };
      });
      if (programDaysCache.size > 24) programDaysCache.clear();
      programDaysCache.set(cacheKey, days);
      return days.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e })) }));
    },

    // Deload week state. Offered after a stalled lift, never applied on its own.
    // Device-local on purpose: it is a week of intent, not a record, and the
    // synced settings only carry unit and language.
    getDeload() {
      return activeDeload(load().settings.deload);
    },

    startDeloadWeek() {
      const s = load();
      const next = newDeload(todayISO());
      if (!next) throw Error("deload_start_failed");
      s.settings.deload = next;
      if (!save(s)) throw Error("deload_save_failed");
      return activeDeload(next, todayISO());
    },

    endDeloadWeek() {
      const s = load();
      delete s.settings.deload;
      if (!save(s)) throw Error("deload_save_failed");
      return null;
    },

    // Flat set of every exercise id that belongs to a given program's
    // template — used to scope the Exercises tab to "this program + my own
    // custom exercises" instead of the entire library.
    getProgramExerciseIds(id) {
      if (!this.getPrograms().some((p) => p.id === id)) return new Set();
      const template = this.programTemplate(id);
      return new Set(template.flatMap((d) => d.exerciseIds));
    },

    applyProgram(id) {
      if (!this.getPrograms().some((p) => p.id === id)) return null;
      const s = load();
      s.activeProgramId = id;
      // Auto-generate: make sure every exercise this program's days call for
      // actually exists (and isn't tombstoned) in the user's library, so they
      // can start logging sets immediately with no manual setup.
      const template = this.programTemplate(id);
      const neededIds = new Set(template.flatMap((d) => d.exerciseIds));
      const byId = new Map(s.exercises.map((e) => [e.id, e]));
      const tombstoned = new Set(s.deletedExerciseIds || []);
      neededIds.forEach((eid) => {
        tombstoned.delete(eid);
        if (!byId.has(eid)) {
          const seed = SEED_EXERCISES.find((e) => e.id === eid);
          if (seed) s.exercises.push({ ...seed });
        }
      });
      s.deletedExerciseIds = Array.from(tombstoned);
      save(s);
      return this.getActiveProgram();
    },

    stopProgram() {
      const s = load();
      const prev = s.activeProgramId || null;
      s.activeProgramId = null;
      save(s);
      return prev;
    },

    // ===== Achievements (computed live from real data, never hardcoded) =====
    getAchievements() {
      const s = load();
      const totalSets = Object.values(s.exerciseLogs).reduce((sum, arr) => sum + arr.reduce((a, l) => a + Math.max(1, Number(l.sets) || 1), 0), 0);
      const bestStreak = this.getBestStreak();
      const level = s.profile.level;
      const goalHit = goalReached(s.goalWeight, s.weightLogs);

      const days = s.workoutDays.length;
      const foodDays = (s.foodLog || []).length;
      const weighIns = s.weightLogs.length;
      const prs = this.getRecentPRs(100000).length;
      const tier = (id, name, cur, target) => ({ id, name, unlocked: cur >= target, progress: Math.min(cur, target), target });
      return [
        tier("streak7", "أسبوع كامل", bestStreak, 7),
        tier("streak14", "14 يوم متتالي", bestStreak, 14),
        tier("streak30", "30 يوم متتالي", bestStreak, 30),
        tier("sets10", "10 مجموعات مسجّلة", totalSets, 10),
        tier("sets50", "50 مجموعة مسجّلة", totalSets, 50),
        tier("sets100", "100 مجموعة مسجّلة", totalSets, 100),
        tier("days10", "10 أيام تمرين", days, 10),
        tier("days30", "30 يوم تمرين", days, 30),
        tier("days100", "100 يوم تمرين", days, 100),
        tier("food7", "سجّلت أكلك 7 أيام", foodDays, 7),
        tier("weigh7", "7 مرات وزن", weighIns, 7),
        tier("level5", "مستوى 5", level, 5),
        tier("firstPR", "أول رقم قياسي", prs, 1),
        tier("pr5", "5 أرقام قياسية", prs, 5),
        tier("challenge30", "تحدي الـ30 يوم 🔥", challenge30Complete(s.workoutDays, s.cheatDays || []), 1),
        { id: "goal", name: "تحقيق هدف الوزن", unlocked: goalHit },
      ];
    },

    getRecentExerciseLogs(limit = 3) {
      const s = load();
      const rows = [];
      Object.keys(s.exerciseLogs).forEach((exerciseId) => {
        const ex = normalizeExercise((s.exercises || []).find((e) => e.id === exerciseId));
        (s.exerciseLogs[exerciseId] || []).forEach((l, li) => {
          rows.push({
            exerciseId, li, at: l.at || 0, date: l.date, weight: l.weight, sets: l.sets, reps: l.reps, unit: ex ? ex.unit : "reps",
            name: ex ? ex.name : exerciseId,
            muscle: ex ? ex.muscle : "chest",
            muscleLabel: ex ? ex.muscleLabel : "",
          });
        });
      });
      // Newest day first. Within a day the log order is not comparable across exercises, so keep it stable.
      rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.at - a.at) || (b.li - a.li)));
      return rows.slice(0, limit);
    },

    // ===== i18n =====
    t(key) { return tr(key); },
    applyI18n() { applyI18n(); },

    // =========================================================
    // Edit / delete log entries (with undo)
    // Every delete* returns an undo snapshot; pass it to restore(). Deletes
    // are also recorded in s.pendingDeletes so the sync layer can remove the
    // remote row and so a pull can't bring the row back in the meantime.
    // =========================================================
    _tomb(s, list, key) {
      if (!s.pendingDeletes[list].includes(key)) s.pendingDeletes[list].push(key);
    },
    _untomb(s, list, key) {
      s.pendingDeletes[list] = s.pendingDeletes[list].filter((k) => k !== key);
    },
    getPendingDeletes() {
      return load().pendingDeletes;
    },
    clearPendingDeletes(list, keys) {
      const s = load();
      const drop = new Set(keys);
      s.pendingDeletes[list] = s.pendingDeletes[list].filter((k) => !drop.has(k));
      save(s);
    },

    /** Newest first. */
    getWeightEntries() {
      return load().weightLogs.slice().reverse();
    },
    deleteWeightEntry(date) {
      const s = load();
      const entry = s.weightLogs.find((w) => w.date === date);
      if (!entry) return null;
      s.weightLogs = s.weightLogs.filter((w) => w.date !== date);
      this._tomb(s, "weight", date);
      save(s);
      return { kind: "weight", entry: { ...entry } };
    },
    updateWeightEntry(date, weight, bodyFat) {
      const s = load();
      const entry = s.weightLogs.find((w) => w.date === date);
      const w = Number(weight);
      if (!entry || !(w > 0)) return null;
      const before = { ...entry };
      entry.weight = w;
      if (bodyFat !== undefined) entry.bodyFat = bodyFat == null || bodyFat === "" ? null : Number(bodyFat);
      save(s);
      return { kind: "weight-edit", entry: before };
    },

    getNutritionStreak() {
      const s = load();
      return foodStreak(s.foodLog, s.cheatDays || [], this.getDailyCalorieTarget());
    },

    getNutritionAdherentDays(days) {
      const s = load();
      const target = this.getDailyCalorieTarget();
      const cutoff = windowStart(todayISO(), days);
      return s.foodLog.filter((d) => d.date >= cutoff && isAdherentDay(d, target)).length;
    },

    getNutritionWeek() {
      const s = load();
      return foodWeek(s.foodLog, this.getDailyCalorieTarget());
    },

    /** Today and past days that have food entries, newest first, with each item's index. */
    getFoodDays() {
      return load().foodLog.filter((f) => f.items && f.items.length).slice().reverse();
    },
    _recalcFoodDay(day) {
      const sum = (k) => day.items.reduce((a, i) => a + (Number(i[k]) || 0), 0);
      day.totalKcal = Math.round(sum("kcal"));
      day.totalProtein = Math.round(sum("protein") * 10) / 10;
      day.totalCarbs = Math.round(sum("carbs") * 10) / 10;
      day.totalFat = Math.round(sum("fat") * 10) / 10;
    },
    deleteFoodItem(date, index) {
      const s = load();
      const day = s.foodLog.find((f) => f.date === date);
      if (!day || !day.items[index]) return null;
      const item = day.items[index];
      day.items.splice(index, 1);
      if (day.items.length === 0) {
        s.foodLog = s.foodLog.filter((f) => f.date !== date);
        this._tomb(s, "food", date);
      } else {
        this._recalcFoodDay(day);
      }
      save(s);
      return { kind: "food", date, index, item: { ...item } };
    },
    /** Change the grams of one item; kcal/macros scale linearly. */
    updateFoodItemGrams(date, index, grams) {
      const s = load();
      const day = s.foodLog.find((f) => f.date === date);
      const g = Number(grams);
      if (!day || !day.items[index] || !(g > 0) || g > 5000) return null;
      const item = day.items[index];
      const before = { ...item };
      const ratio = item.grams > 0 ? g / item.grams : 1;
      item.grams = g;
      item.kcal = Math.round(item.kcal * ratio);
      item.protein = Math.round(item.protein * ratio * 10) / 10;
      item.carbs = Math.round(item.carbs * ratio * 10) / 10;
      item.fat = Math.round(item.fat * ratio * 10) / 10;
      this._recalcFoodDay(day);
      save(s);
      return { kind: "food-edit", date, index, item: before };
    },

    /** Edit any field of one food item. Validates ranges; returns an undo snapshot or null. */
    updateFoodItem(date, index, patch) {
      const s = load();
      const day = s.foodLog.find((f) => f.date === date);
      if (!day || !day.items[index] || !patch) return null;
      const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
      const name = String(patch.name ?? "").trim().slice(0, 60);
      const grams = num(patch.grams, 5000), kcal = num(patch.kcal, 5000);
      const protein = num(patch.protein ?? 0, 500), carbs = num(patch.carbs ?? 0, 1000), fat = num(patch.fat ?? 0, 500);
      if (!name || !(grams > 0) || kcal == null || protein == null || carbs == null || fat == null) return null;
      const item = day.items[index];
      const before = { ...item };
      Object.assign(item, { name, grams, kcal: Math.round(kcal), protein: Math.round(protein * 10) / 10, carbs: Math.round(carbs * 10) / 10, fat: Math.round(fat * 10) / 10 });
      this._recalcFoodDay(day);
      save(s);
      return { kind: "food-edit", date, index, item: before };
    },

    /** Flat list of every logged set, newest first. `i` is the index in that exercise's array. */
    getExerciseLogEntries(limit = 200) {
      const s = load();
      const out = [];
      Object.entries(s.exerciseLogs).forEach(([exerciseId, logs]) => {
        const ex = (s.exercises || []).find((e) => e.id === exerciseId);
        logs.forEach((l, i) => out.push({ exerciseId, name: ex ? ex.name : exerciseId, i, ...l }));
      });
      out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.i - a.i));
      return out.slice(0, limit);
    },
    _logKey(exerciseId, l) {
      return exerciseLogKey(exerciseId,l);
    },
    deleteExerciseLog(exerciseId, index) {
      const s = load();
      const logs = s.exerciseLogs[exerciseId];
      if (!logs || !logs[index]) return null;
      const [removed] = logs.splice(index, 1);
      if (!logs.length) delete s.exerciseLogs[exerciseId];
      const key = this._logKey(exerciseId, removed);
      // another identical set may remain; only tombstone when none are left
      const stillThere = (s.exerciseLogs[exerciseId] || []).some((l) => this._logKey(exerciseId, l) === key);
      if (!stillThere) this._tomb(s, "exerciseLogs", key);
      // drop the PR this set created, if any
      let removedPR = null;
      const pi = s.prHistory.findIndex((p) => p.exerciseId === exerciseId && p.date === removed.date && p.weight === removed.weight);
      if (pi >= 0 && !stillThere) {
        [removedPR] = s.prHistory.splice(pi, 1);
        this._tomb(s, "prs", `${removedPR.exerciseId}|${removedPR.date}|${removedPR.weight}|${removedPR.prevWeight}`);
      }
      if (removed.xp) {
        this._addXP(s, -25);
        if (s.profile.xpDay && s.profile.xpDay.date === removed.date && s.profile.xpDay.n > 0) s.profile.xpDay.n -= 1;
      }
      save(s);
      return { kind: "exerciseLog", exerciseId, index, log: { ...removed }, pr: removedPR };
    },
    updateExerciseLog(exerciseId, index, { weight, sets, reps }) {
      const s = load();
      const logs = s.exerciseLogs[exerciseId];
      if (!logs || !logs[index]) return null;
      const w = Number(weight), st = Number(sets), r = Number(reps);
      if (!Number.isFinite(w) || w < 0 || w > LIMITS.logWeight || !Number.isInteger(st) || st < 1 || st > LIMITS.logSets || !Number.isInteger(r) || r < 1 || r > LIMITS.logReps) return null;
      const old = { ...logs[index] };
      // delete the old row (tombstoned for sync), then write the new values in place
      const oldKey = this._logKey(exerciseId, old);
      logs[index] = { ...old, ...(validLogId(old.id)?{id:crypto.randomUUID()}:{}), date: old.date, weight: w, sets: st, reps: r, ...(st!==1 ? {rir:undefined} : {}) };
      const stillThere = logs.some((l) => this._logKey(exerciseId, l) === oldKey);
      if (!stillThere) this._tomb(s, "exerciseLogs", oldKey);
      this._untomb(s, "exerciseLogs", this._logKey(exerciseId, logs[index]));
      save(s);
      return { kind: "exerciseLog-edit", exerciseId, index, log: old };
    },

    /** Undo anything returned by the delete and update methods above. */
    restore(snap) {
      if (!snap) return false;
      const s = load();
      if (snap.kind === "weight") {
        s.weightLogs.push(snap.entry);
        s.weightLogs.sort((a, b) => (a.date > b.date ? 1 : -1));
        this._untomb(s, "weight", snap.entry.date);
      } else if (snap.kind === "weight-edit") {
        const e = s.weightLogs.find((w) => w.date === snap.entry.date);
        if (e) Object.assign(e, snap.entry);
      } else if (snap.kind === "food") {
        let day = s.foodLog.find((f) => f.date === snap.date);
        if (!day) {
          day = { date: snap.date, items: [], totalKcal: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };
          s.foodLog.push(day);
          s.foodLog.sort((a, b) => (a.date > b.date ? 1 : -1));
        }
        day.items.splice(Math.min(snap.index, day.items.length), 0, snap.item);
        this._recalcFoodDay(day);
        this._untomb(s, "food", snap.date);
      } else if (snap.kind === "food-edit") {
        const day = s.foodLog.find((f) => f.date === snap.date);
        if (day && day.items[snap.index]) {
          day.items[snap.index] = snap.item;
          this._recalcFoodDay(day);
        }
      } else if (snap.kind === "exerciseLog") {
        if (!s.exerciseLogs[snap.exerciseId]) s.exerciseLogs[snap.exerciseId] = [];
        const arr = s.exerciseLogs[snap.exerciseId];
        arr.splice(Math.min(snap.index, arr.length), 0, snap.log);
        if (snap.log.xp) {
          this._addXP(s, 25);
          if (s.profile.xpDay && s.profile.xpDay.date === snap.log.date) s.profile.xpDay.n += 1;
        }
        this._untomb(s, "exerciseLogs", this._logKey(snap.exerciseId, snap.log));
        if (snap.pr) {
          s.prHistory.push(snap.pr);
          s.prHistory.sort((a, b) => (a.date < b.date ? 1 : -1));
          this._untomb(s, "prs", `${snap.pr.exerciseId}|${snap.pr.date}|${snap.pr.weight}|${snap.pr.prevWeight}`);
        }
      } else if (snap.kind === "exerciseLog-edit") {
        const arr = s.exerciseLogs[snap.exerciseId];
        if (arr && arr[snap.index]) {
          const cur = arr[snap.index];
          arr[snap.index] = snap.log;
          this._untomb(s, "exerciseLogs", this._logKey(snap.exerciseId, snap.log));
          const curKey = this._logKey(snap.exerciseId, cur);
          if (!arr.some((l) => this._logKey(snap.exerciseId, l) === curKey)) this._tomb(s, "exerciseLogs", curKey);
        }
      } else return false;
      save(s);
      return true;
    },

    // Account-preserving training reset. One durable write preserves identity and library even if storage is full.
    resetTrainingData() {
      const old=load(), fresh=defaultState();
      fresh.profile={...old.profile,level:1,xp:0,xpNext:500};delete fresh.profile.xpDay;
      for(const key of ['exercises','favorites','hiddenExercises','savedMeals','settings','deletedExerciseIds'])if(old[key]!==undefined)fresh[key]=old[key];
      if(!save(fresh))throw Error('local_cleanup_failed');
      return fresh;
    },

    getSupersets() {return load().supersets || [];},
    saveSuperset(row) {
      if(!row.id || row.first===row.second || ![row.first,row.second].every(id=>this.getExerciseById(id)) || !Number.isInteger(row.rounds)||row.rounds<1||row.rounds>8||!Number.isFinite(row.rest)||row.rest<15||row.rest>300)throw Error("راجع التمارين والجولات والراحة.");
      const s=load();s.supersets=[row,...(s.supersets||[]).filter(x=>x.id!==row.id)].slice(0,40);if(!save(s))throw Error("الحفظ متعملش.");
    },
    deleteSuperset(id){const s=load();s.supersets=(s.supersets||[]).filter(x=>x.id!==id);if(!save(s))throw Error("الحذف متعملش.");},
    getSwapFoods() {
      const seen = new Set();
      return [...activeRemoteFoods(),...FOOD_DB].filter(f=>{const n=f.names?.[0];if(!n||seen.has(n)||!(f.per100?.kcal>0))return false;seen.add(n);return true;}).map(f=>({name:f.names[0],aliases:f.names,per100:f.per100}));
    },
    getWeeklyCheckIns() { return [...(load().weeklyCheckIns || [])].sort((a,b) => b.date.localeCompare(a.date)); },
    saveWeeklyCheckIn(row) {
      const s = load();
      s.weeklyCheckIns = [row, ...(s.weeklyCheckIns || []).filter(x => x.week !== row.week)].slice(0,104);
      if (!save(s)) throw Error("الحفظ متعملش. راجع مساحة الجهاز وجرب تاني.");
      return row;
    },
    deleteWeeklyCheckIn(week) {
      const s = load(); s.weeklyCheckIns = (s.weeklyCheckIns || []).filter(x => x.week !== week);
      if (!save(s)) throw Error("الحذف متعملش. جرب تاني.");
    },

    // ===== Danger zone =====
    resetAllData() {
      const fresh = defaultState();
      save(fresh);
      return fresh;
    },

    // =========================================================
    // Sync support (Phase 3) — additive only. Nothing above this
    // line was touched to build these; they read/write the same
    // `state` shape via the same load()/save() the rest of the
    // store already uses.
    // =========================================================

    /** Subscribe to local writes. Returns an unsubscribe function. */
    onChange(fn) {
      changeListeners.add(fn);
      return () => changeListeners.delete(fn);
    },

    /** Sprint 3: explicit escape hatch to force the next read to re-parse
        from localStorage instead of serving the in-memory cache. Not
        needed by any normal flow (every mutation already goes through
        save(), which keeps the cache correct) — this exists so any future
        exceptional case has one documented place to invalidate, instead of
        resetting cache state ad hoc elsewhere in the codebase. */
    invalidateCache() {
      // Same escape hatch as the internal invalidateCache(): it has to drop the
      // derived caches too, or a caller that bypasses save() (a direct localStorage
      // write, a test fixture) would keep reading a stale exercise library or
      // program days after the data underneath it changed.
      invalidateCache();
    },

    /** True if there's nothing a first-login migration would need to upload. */
    isLocalDataEmpty() {
      const s = load();
      return (
        !s.weightLogs.length &&
        !s.foodLog.length &&
        Object.keys(s.exerciseLogs).length === 0 &&
        !s.prHistory.length &&
        !s.workoutDays.length &&
        s.exercises.length === SEED_EXERCISES.length &&
        !s.profile.name && !s.profile.username && !s.profile.bio
      );
    },

    /** Raw local state for the sync engine to read — push-shaping happens in sync/domains.js, not here. */
    clearGuestPendingDeletes() {
      const s = load();
      s.pendingDeletes = { weight: [], food: [], exerciseLogs: [], prs: [] };
      s.deletedExerciseIds = [];
      save(s);
    },

    getRawStateForSync() {
      return load();
    },

    // --- Merge (pull direction) ---------------------------------------
    // Profile/weight/food: server is authoritative once fetched (push
    // always runs before pull in the sync cycle — see syncManager.js —
    // so by the time we merge, any local edit has already been sent).
    // Exercise logs/PRs/workout days: union merge, keyed by the
    // deterministic id the sync layer computed for each local row.

    mergeProfileFromRemote(remote) {
      if (!remote) return;
      const s = load();
      s.profile.name = remote.name ?? s.profile.name;
      s.profile.username = remote.username ?? s.profile.username;
      s.profile.bio = remote.bio ?? s.profile.bio;
      s.profile.avatar = remote.avatar ?? s.profile.avatar;
      s.profile.cover = remote.cover ?? s.profile.cover;
      s.profile.coverGradient = remote.cover_gradient ?? s.profile.coverGradient;
      s.profile.gender = remote.gender ?? s.profile.gender;
      s.profile.heightCm = remote.height_cm ?? s.profile.heightCm;
      s.profile.level = remote.level ?? s.profile.level;
      s.profile.xp = remote.xp ?? s.profile.xp;
      s.profile.xpNext = remote.xp_next ?? s.profile.xpNext;
      s.goalWeight = remote.goal_weight ?? s.goalWeight;
      s.activeProgramId = remote.active_program_id ?? s.activeProgramId;
      s.bestStreak = Math.max(s.bestStreak, remote.best_streak ?? 0);
      s.settings.unit = remote.unit ?? s.settings.unit;
      s.settings.lang = remote.lang ?? s.settings.lang;
      s.settings.notifEnabled = remote.notif_enabled ?? s.settings.notifEnabled;
      s.settings.notifTime = remote.notif_time ?? s.settings.notifTime;
      save(s);
    },

    applySyncedMutableRow(table,key,row){
      const s=load();
      if(table==='profiles'){
       if(!row)throw Error('profile_missing');
       const profileMap={name:'name',username:'username',bio:'bio',avatar:'avatar',cover:'cover',cover_gradient:'coverGradient',gender:'gender',height_cm:'heightCm',level:'level',xp:'xp',xp_next:'xpNext',member_since:'memberSince'};
       for(const [remote,local] of Object.entries(profileMap))if(Object.hasOwn(row,remote))s.profile[local]=row[remote];
       for(const [remote,local] of [['goal_weight','goalWeight'],['active_program_id','activeProgramId'],['best_streak','bestStreak']])if(Object.hasOwn(row,remote))s[local]=row[remote];
       for(const [remote,local] of [['unit','unit'],['lang','lang'],['notif_enabled','notifEnabled'],['notif_time','notifTime']])if(Object.hasOwn(row,remote))s.settings[local]=row[remote];
      }else if(table==='weight_logs'){
       s.weightLogs=s.weightLogs.filter(r=>r.date!==key);if(row)s.weightLogs.push({date:row.date,weight:Number(row.weight),bodyFat:row.body_fat==null?null:Number(row.body_fat)});s.weightLogs.sort((a,b)=>a.date.localeCompare(b.date));s.pendingDeletes.weight=s.pendingDeletes.weight.filter(k=>k!==key);
      }else if(table==='food_log'){
       s.foodLog=s.foodLog.filter(r=>r.date!==key);if(row)s.foodLog.push({date:row.date,items:row.items,totalKcal:row.total_kcal,totalProtein:row.total_protein,totalCarbs:row.total_carbs,totalFat:row.total_fat});s.foodLog.sort((a,b)=>a.date.localeCompare(b.date));s.pendingDeletes.food=s.pendingDeletes.food.filter(k=>k!==key);
      }else if(table==='exercises'){
       s.exercises=s.exercises.filter(r=>r.id!==key);if(row)s.exercises.push({id:row.id,name:row.name,muscle:row.muscle,muscleLabel:this.getMuscleMeta(row.muscle).label,secondary:row.secondary||'',sets:row.sets,reps:row.reps,custom:true});s.deletedExerciseIds=s.deletedExerciseIds.filter(k=>k!==key);
      }else throw Error('invalid_sync_table');
      if(!save(s))throw Error('mutable_merge_save_failed');
    },

    mergeWeightLogsFromRemote(remoteRows) {
      const s = load();
      const byDate = new Map(s.weightLogs.map((w) => [w.date, w]));
      const gone = new Set(s.pendingDeletes.weight);
      remoteRows.forEach((r) => {
        if (gone.has(r.date)) return; // deleted locally, delete not yet confirmed remotely
        byDate.set(r.date, { date: r.date, weight: Number(r.weight), bodyFat: r.body_fat != null ? Number(r.body_fat) : null });
      });
      s.weightLogs = Array.from(byDate.values()).sort((a, b) => (a.date > b.date ? 1 : -1));
      save(s);
    },

    mergeFoodLogFromRemote(remoteRows) {
      const s = load();
      const byDate = new Map(s.foodLog.map((f) => [f.date, f]));
      const gone = new Set(s.pendingDeletes.food);
      remoteRows.forEach((r) => {
        if (gone.has(r.date)) return;
        byDate.set(r.date, {
          date: r.date, items: r.items || [],
          totalKcal: Number(r.total_kcal) || 0, totalProtein: Number(r.total_protein) || 0,
          totalCarbs: Number(r.total_carbs) || 0, totalFat: Number(r.total_fat) || 0,
        });
      });
      s.foodLog = Array.from(byDate.values()).sort((a, b) => (a.date > b.date ? 1 : -1));
      save(s);
    },

    /** Custom exercise ids deleted locally but not yet confirmed deleted on the server. */
    getDeletedExerciseIds() {
      return load().deletedExerciseIds || [];
    },

    /** Called by the sync layer once a tombstoned id's remote row is actually gone. */
    clearDeletedExerciseId(id) {
      const s = load();
      s.deletedExerciseIds = (s.deletedExerciseIds || []).filter((x) => x !== id);
      save(s);
    },

    mergeExercisesFromRemote(remoteRows) {
      const s = load();
      const tombstoned = new Set(s.deletedExerciseIds || []);
      const byId = new Map(s.exercises.map((e) => [e.id, e]));
      remoteRows.forEach((r) => {
        if (tombstoned.has(r.id)) return; // deleted locally, not yet pushed/confirmed — don't resurrect it
        const meta = this.getMuscleMeta(r.muscle);
        byId.set(r.id, { id: r.id, name: r.name, muscle: r.muscle, muscleLabel: meta.label, secondary: r.secondary || "", sets: r.sets, reps: r.reps, custom: true });
      });
      s.exercises = Array.from(byId.values());
      save(s);
    },

    /** Union-merge by stable per-set id, with deterministic legacy compatibility. */
    mergeExerciseLogsFromRemote(remoteRows) {
      const s = load();
      const seen = new Set();
      Object.entries(s.exerciseLogs).forEach(([exId, arr]) => {
        arr.forEach((l) => {seen.add(exerciseLogKey(exId,l));const owner=localStorage.getItem("gymak_local_data_owner_v1");if(owner)seen.add("id:"+exerciseLogId(owner,exId,l));});
      });
      const gone = new Set(s.pendingDeletes.exerciseLogs);
      remoteRows.forEach((r) => {
        const legacyKey = `${r.exercise_id}|${r.date}|${r.weight}|${r.sets}|${r.reps}`;
        const key=exerciseLogKey(r.exercise_id,r);
        if (gone.has(key)||gone.has(legacyKey)) return;
        if (seen.has(key)||(!validLogId(r.id)&&seen.has(legacyKey))) return;
        seen.add(key);
        if (!s.exerciseLogs[r.exercise_id]) s.exerciseLogs[r.exercise_id] = [];
        s.exerciseLogs[r.exercise_id].push({ ...(validLogId(r.id)?{id:r.id}:{}), date: r.date, weight: Number(r.weight), sets: r.sets, reps: r.reps, ...(Number.isInteger(r.rir)&&r.rir>=0&&r.rir<=5?{rir:r.rir}:{}), ...(r.client_logged_at&&Number.isFinite(Date.parse(r.client_logged_at))?{at:Date.parse(r.client_logged_at)}:{}) });
        s.exerciseLogs[r.exercise_id].sort((a, b) => (a.date > b.date ? 1 : -1));
        this._markWorkoutDay(s, r.date);
      });
      save(s);
    },

    mergePRHistoryFromRemote(remoteRows) {
      const s = load();
      const seen = new Set(s.prHistory.map((p) => `${p.exerciseId}|${p.date}|${p.weight}|${p.prevWeight}`));
      const gone = new Set(s.pendingDeletes.prs);
      remoteRows.forEach((r) => {
        const key = `${r.exercise_id}|${r.date}|${r.weight}|${r.prev_weight}`;
        if (gone.has(key)) return;
        if (seen.has(key)) return;
        seen.add(key);
        s.prHistory.push({ exerciseId: r.exercise_id, exerciseName: r.exercise_name, weight: Number(r.weight), prevWeight: Number(r.prev_weight), date: r.date });
      });
      s.prHistory.sort((a, b) => (a.date < b.date ? 1 : -1));
      save(s);
    },

    mergeWorkoutDaysFromRemote(remoteDates) {
      const s = load();
      const existing = new Set(s.workoutDays);
      remoteDates.forEach((d) => existing.add(d));
      s.workoutDays = Array.from(existing).sort();
      save(s);
    },
  };

export const GymakStore = Store;
export default Store;
