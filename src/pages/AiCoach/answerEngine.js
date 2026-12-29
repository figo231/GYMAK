import Store from "../../lib/store/gymakStore";
import { parseNumberInput } from "../../lib/numInput";
import { fmt } from "../../lib/format";
import { setsRepsFull } from "../../lib/exerciseMeta";
import { tx, txf } from "../../lib/i18n/tx";
import { GOAL_MODES } from "../../lib/goalModes";
import { goalWeightWarning } from "../../lib/profileLogic";

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function welcomeMessage() {
  const streak = Store.getStreak();
  const progress = Store.getStrengthProgress(1)[0];
  const profile = Store.getProfile();
  const namePart = profile.name ? txf(`يا {0}`, [profile.name]) : "";
  if (streak >= 3 && progress) {
    return txf(`أهلاً {0}! مكمّل {1} يوم متتالي، وقوتك في {2} زادت من {3} لـ {4} كجم. حابب أساعدك في إيه النهاردة؟`, [namePart, streak, progress.name, progress.from, progress.to]);
  }
  if (streak >= 1) {
    return txf(`أهلاً {0}! مكمّل {1} يوم متتالي، استمر كده. حابب أساعدك في إيه؟`, [namePart, streak]);
  }
  return txf(`أهلاً {0}! دوّن أول تمرين أو وزن عشان أقدر أحلل تقدمك وأساعدك أكتر. حابب أساعدك في إيه؟`, [namePart]);
}

function findExerciseByName(text) {
  const all = Store.getExercises();
  const norm = (s) => s.toLowerCase().trim();
  return all.find((ex) => norm(text).includes(norm(ex.name))) || null;
}

// ===== Reading what the person actually said =====
// The engine is a rule-based advisor, not a model: it can only respect the
// question if it reads the constraints in it. Before this, "85kg, 175cm, cut at
// home with no equipment" matched none of the keyword branches and fell through
// to the generic "برنامج" answer, which recommended Push Pull Legs (a 5-6 day
// gym bulk split) because the recommendation only looked at gender.
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
function plainDigits(value) {
  return String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)));
}

const PLAN_WORDS = ["برنامج", "برنامجي", "خطة", "خطتي", "اقترح", "اقتراح", "تمرين", "تمارين", "روتين", "جدول", "workout", "plan", "split", "routine"];
const HOME_WORDS = ["في البيت", "بالبيت", "البيت", "بيتي", "المنزل", "منزلي", "هوم", "home"];
const GYM_WORDS = ["الجيم", "جيم", "النادي", "نادي", "gym"];
const NO_EQUIP_WORDS = ["بدون أدوات", "من غير أدوات", "مفيش أدوات", "مش عندي أدوات", "بدون معدات", "من غير معدات", "بدون أجهزة", "من غير أجهزة", "بدون اجهزة", "من غير اجهزه", "no equipment", "bodyweight", "وزن الجسم"];
const CUT_WORDS = ["تنشيف", "أخس", "اخس", "خسارة وزن", "خسارة", "نزّل وزن", "نزل وزن", "أنزل وزن", "انزل وزن", "فقدان وزن", "حرق دهون", "دايت", "عجز سعرات", "cut"];
const BULK_WORDS = ["تضخيم", "ضخامة", "أضخم", "اضخم", "ضخم", "أزيد وزن", "ازيد وزن", "زيادة وزن", "بلك", "bulk"];

export function readTrainingContext(raw) {
  const text = plainDigits(raw).toLowerCase().trim();
  const has = (list) => list.some((w) => text.includes(w));
  const w = text.match(/(\d{2,3}(?:[.,]\d+)?)\s*(?:كجم|كج|كيلو|كيلوجرام|kg)/);
  const h = text.match(/(\d{3})\s*(?:سم|سنتي|سنتيمتر|cm)/);
  const weightKg = w ? parseNumberInput(w[1]) : null;
  const heightCm = h ? parseNumberInput(h[1]) : null;
  const goal = has(CUT_WORDS) ? "cut" : has(BULK_WORDS) ? "bulk" : null;
  const noEquipment = has(NO_EQUIP_WORDS);
  const venue = has(HOME_WORDS) ? "home" : has(GYM_WORDS) ? "gym" : null;
  return {
    text,
    weightKg: weightKg && weightKg >= 30 && weightKg <= 300 ? weightKg : null,
    heightCm: heightCm && heightCm >= 120 && heightCm <= 230 ? heightCm : null,
    goal,
    venue: venue || (noEquipment ? "home" : null),
    noEquipment,
    wantsPlan: has(PLAN_WORDS),
  };
}

/** True only when the question actually carries a constraint worth building a plan around. */
export function hasPlanConstraint(ctx) {
  const constraint = !!(ctx.weightKg || ctx.heightCm || ctx.goal || ctx.venue || ctx.noEquipment);
  if ((ctx.weightKg && ctx.heightCm) || (ctx.goal && (ctx.venue || ctx.noEquipment))) return true;
  return !!(ctx.wantsPlan && constraint);
}

// Bodyweight days. Names match the exercise library where it has the movement;
// the rest are plain bodyweight moves the person can add as a custom exercise.
const HOME_PLAN_DAYS = [
  { day: "A — دفع وكور", moves: [["ضغط (Push-up)", "3×10-15"], ["ديبس على كرسي", "3×8-12"], ["بلانك (Plank)", "3×30-45 ثانية"]] },
  { day: "B — أرجل", moves: [["سكوات وزن الجسم", "4×15"], ["جسر المؤخرة", "3×15"], ["تقدم في المكان (Lunge)", "3×10 لكل رجل"], ["سمانة واقف", "3×20"]] },
  { day: "C — سحب وكور", moves: [["عقلة (Pull-up) أو سحب بمنشفة", "3×5-8"], ["سوبرمان", "3×12"], ["رفع أرجل مستلقي", "3×12"], ["بلانك جانبي", "2×20-30 ثانية"]] },
];

function goalLabel(goal) {
  if (goal === "cut") return tx("تنشيف");
  if (goal === "bulk") return tx("تضخيم");
  return null;
}

/** The answer to a plan question, built from the constraints in it and the user's own data. */
export function planAnswer(ctx, store = Store) {
  const latest = typeof store.getLatestWeight === "function" ? store.getLatestWeight() : null;
  const weight = ctx.weightKg || (latest ? latest.weight : null);
  const known = [];
  if (weight) known.push(txf("{0} كجم", [fmt(weight)]));
  if (ctx.heightCm) known.push(txf("{0} سم", [ctx.heightCm]));
  const label = goalLabel(ctx.goal);
  if (label) known.push(txf("هدفك {0}", [label]));
  if (ctx.venue === "home") known.push(tx("في البيت"));
  if (ctx.noEquipment) known.push(tx("من غير أدوات"));

  const parts = [];
  parts.push(known.length ? txf("فهمت من كلامك: {0}.", [known.join("، ")]) : tx("فهمت إنك عايز خطة."));

  if (ctx.venue === "home" || ctx.noEquipment) {
    parts.push(tx("خطة 3 أيام في الأسبوع بالوزن الجسمي، كل جلسة 30-40 دقيقة:"));
    for (const d of HOME_PLAN_DAYS) {
      parts.push(txf("• اليوم {0}: {1}", [d.day, d.moves.map(([name, sets]) => txf("{0} {1}", [name, sets])).join("، ")]));
    }
    parts.push(tx("التمارين اللي مش في مكتبة التطبيق (زي سكوات وزن الجسم وجسر المؤخرة) تقدر تضيفها كتمرين مخصص من صفحة التمارين وتتابعها."));
  } else {
    const programs = typeof store.getPrograms === "function" ? store.getPrograms() : [];
    const recId = typeof store.getRecommendedProgramId === "function" ? store.getRecommendedProgramId() : null;
    // The goal in the question wins over the goal stored in the profile: someone
    // who says "تنشيف" today should not get the bulk split their profile still holds.
    const byGoal = ctx.goal ? programs.filter((p) => p.goal === ctx.goal) : [];
    const prog = byGoal.find((p) => p.id === recId) || byGoal[0] || (recId ? programs.find((p) => p.id === recId) : null);
    if (prog) {
      parts.push(txf("أنسب برنامج جاهز في التطبيق لحالتك: {0} ({1}). {2}", [prog.name, prog.daysPerWeek, prog.desc]));
      parts.push(tx("تقدر تطبقه من \"برامج التدريب الجاهزة\" في صفحة حسابي."));
    } else {
      parts.push(tx("اختار برنامج من \"برامج التدريب الجاهزة\" في صفحة حسابي حسب عدد أيامك المتاحة."));
    }
  }

  if (weight) {
    const protein = Math.round(weight * (ctx.goal === "cut" ? GOAL_MODES.cut.protein : GOAL_MODES.bulk.protein)); // same table as the Food page
    parts.push(txf("التغذية: بروتينك اليومي حوالي {0} جم.", [protein]));
    if (ctx.goal === "cut") {
      parts.push(tx("ابدأ بعجز حوالي 300 إلى 500 سعرة تحت احتياجك، مع مشي يومي. المعدل العملي للخسارة لحد حوالي 1% من وزنك في الأسبوع، والأبطأ أسهل في الحفاظ على العضل. ده إرشاد عملي مش رقم مثبت لكل الناس، وما تنزلش تحت 1200 سعرة (ستات) أو 1500 (رجال) من غير دكتور."));
    } else if (ctx.goal === "bulk") {
      parts.push(tx("زوّد حوالي 250 إلى 400 سعرة فوق احتياجك، والزيادة العملية حوالي 0.25 إلى 0.5% من وزنك في الأسبوع. ده إرشاد عملي مش رقم مثبت لكل الناس."));
    } else {
      parts.push(tx("خلي سعراتك قريبة من احتياجك، والبروتين موزّع على 3-4 وجبات."));
    }
  }

  if (ctx.weightKg && ctx.heightCm) {
    const bmi = +(ctx.weightKg / Math.pow(ctx.heightCm / 100, 2)).toFixed(1);
    parts.push(txf("مؤشر كتلة الجسم بالأرقام اللي كتبتها: {0}. ده تقدير عام مبيفرّقش بين العضل والدهون.", [bmi]));
  }

  parts.push(tx("الخطة دي اقتراح مبني على قواعد جاهزة وبياناتك، مش برنامج مخصص من مدرب حقيقي ولا تشخيص طبي."));
  return parts.join("\n\n");
}

/**
 * Pure-ish answer engine. The one original branch that needed window.prompt()
 * (goal weight) is handled by the caller: if this function returns the special
 * { needsGoalPrompt: true } marker, AiCoach.jsx opens the async dialog and
 * calls resolveGoalAnswer() with the result.
 */
export function answerFor(q) {
  const text = q.toLowerCase().trim();
  const profile = Store.getProfile();

  if (/^(أهلا|اهلا|هاي|هلا|صباح|مساء|hi|hello)/.test(text)) {
    return pick([
      tx("أهلاً بيك! جاهز نشتغل على تمرينك النهاردة؟"),
      tx("هاي! حابب أساعدك في البرنامج، الأكل، ولا تحليل تقدمك؟"),
    ]);
  }
  if (text.includes("شكرا") || text.includes("متشكر") || text.includes("thanks")) {
    return tx("العفو! أنا موجود أي وقت محتاجني، كمّل كده 💪");
  }

  // Matches the user's typed Arabic - keep raw, never translate.
  const foodTriggerWords = ["سعرات", "احسب", "إحسب", "اكلت", "أكلت", "هاكل", "فطار", "فطاري", "غدا", "غدائي", "عشا", "عشائي", "وجبة", "كام سعرة"];
  const hasFoodTrigger = foodTriggerWords.some((w) => text.includes(w));
  const foodItems = Store.parseFood(q);
  if (hasFoodTrigger || foodItems.length >= 2) {
    if (!foodItems.length) {
      return tx('اكتبلي الأكلات بوضوح زي: "فطاري 2 بيضة ورغيف عيش بلدي وكوب لبن" وأنا هحسبلك السعرات والبروتين تلقائي.');
    }
    const dayEntry = Store.logFoodEntries(foodItems);
    const target = Store.getDailyCalorieTarget();
    const breakdown = foodItems.map((it) => txf(`• {0} ({1}جم) — {2} سعرة`, [Store.foodDisplayName(it.name), it.grams, it.kcal])).join("\n");
    const mealKcal = foodItems.reduce((a, i) => a + i.kcal, 0);
    let msg = txf(`حسبتلك الوجبة دي:\n{0}\n\nإجمالي الوجبة: {1} سعرة (بروتين {2} جم)\n\nإجمالي سعراتك النهاردة: {3} سعرة`, [breakdown, mealKcal, foodItems.reduce((a, i) => a + i.protein, 0).toFixed(1), dayEntry.totalKcal]);
    if (target) {
      const remaining = target - dayEntry.totalKcal;
      msg += remaining >= 0 ? txf(` من أصل {0} — باقيلك {1} سعرة.`, [target, remaining]) : txf(` من أصل {0} — زودت {1} سعرة عن هدفك.`, [target, Math.abs(remaining)]);
    } else {
      msg += tx(`. سجّل وزنك من الصفحة الرئيسية عشان أقدرلك أحدد هدف سعرات يومي دقيق.`);
    }
    return msg;
  }

  // Plan questions answer the actual constraints (goal, place, equipment, body
  // numbers) instead of falling through to the generic gender-based suggestion.
  const trainingCtx = readTrainingContext(q);
  if (hasPlanConstraint(trainingCtx)) return planAnswer(trainingCtx);

  const foundEx = findExerciseByName(text);
  if (foundEx && (text.includes("ازاي") || text.includes("طريقة") || text.includes("إزاي") || text.includes("اداء") || text.includes("أداء"))) {
    const last = Store.getLastExerciseLog(foundEx.id);
    let msg = txf(`{0} بيستهدف {1}{2}. الرينج المقترح {3}.`, [foundEx.name, foundEx.muscleLabel, foundEx.secondary ? tx(" ومعاه ") + foundEx.secondary : "", setsRepsFull(foundEx)]);
    if (last) msg += txf(` آخر مرة سجلت {0} كجم بـ {1}.`, [last.weight, setsRepsFull(foundEx, last.sets, last.reps)]);
    msg += tx(" تقدر تشوف خطوات الأداء بالتفصيل في صفحة التمرين نفسه.");
    return msg;
  }

  if (text.includes("برنامج")) {
    const active = Store.getActiveProgram();
    if (active) return txf(`عندك حاليًا برنامج {0} مطبّق ({1}). لو عايز تغيّره ادخل على "برامج التدريب الجاهزة" من صفحة حسابي.`, [active.name, active.daysPerWeek]);
    const recId = Store.getRecommendedProgramId();
    const recProg = recId ? Store.getPrograms().find((p) => p.id === recId) : null;
    if (recProg) return txf(`لسه ما اخترتش برنامج. بناءً على بياناتك أقترحلك تجرب "{0}" ({1})، تقدر تطبّقه من "برامج التدريب الجاهزة" في صفحة حسابي.`, [recProg.name, recProg.daysPerWeek]);
    return tx(`لسه ما اخترتش برنامج تدريب. تقدر تختار واحد من "برامج التدريب الجاهزة" في صفحة حسابي حسب مستواك وعدد أيامك المتاحة.`);
  }

  if (text.includes("أكل") || text.includes("اكل") || text.includes("غذائ") || text.includes("تغذية") || text.includes("بروتين") || text.includes("دايت")) {
    const latest = Store.getLatestWeight();
    if (latest) {
      const protein = Store.getProteinTarget() || Math.round(latest.weight * 1.8);
      const cutting = text.includes("تنشيف") || text.includes("خس") || text.includes("نزل وزن");
      const bulking = text.includes("تضخيم") || text.includes("زياد") || text.includes("بلك");
      let extra = "";
      if (cutting) extra = tx(" ولو هدفك تنشيف، خلي عجز السعرات معقول (حوالي 300 إلى 500 سعرة تحت احتياجك، إرشاد عملي) عشان تحافظ على العضل.");
      if (bulking) extra = tx(" ولو هدفك تضخيم، زوّد حوالي 250 إلى 400 سعرة فوق احتياجك مع تدريب مقاومة منتظم (إرشاد عملي).");
      return txf(`بوزنك الحالي ({0} كجم)، هدف بروتين معقول يوميًا حوالي {1} جم. وزّعه على 3-4 وجبات لو ده يريحك. المهم إجمالي اليوم، وتوقيت الوجبات تأثيره صغير. لو عندك مرض في الكلى أو حامل أو بترضّع اسأل دكتور الأول.{2}`, [fmt(latest.weight), protein, extra]);
    }
    return tx("سجّل وزنك الأول من الصفحة الرئيسية عشان أقدر أحسبلك احتياجك من البروتين بدقة.");
  }

  if (text.includes("وجع") || text.includes("ألم") || text.includes("الم ") || text.includes("إصاب") || text.includes("اصاب")) {
    return tx("لو حاسس بألم فعلي (مش مجرد تعب عضلي عادي)، وقف التمرين اللي بيوجعك فورًا ولا تكمل عليه. في أول أيام الإصابة البسيطة خلّي الراحة نسبية وارجع للحركة الخفيفة بالتدريج على قد ما الألم يسمح (المراجع الحديثة بتتحفظ على الثلج والمسكنات المضادة للالتهاب). ولو الألم استمر أو كان قوي أو معاه ورم أو خدر، لازم تشوف دكتور عظام أو مختص علاج طبيعي بدل ما تكمل تمرين. أنا مش بديل عن استشارة طبية.");
  }

  if (text.includes("كسل") || text.includes("مش قادر") || text.includes("تعبان") || text.includes("motivation") || text.includes("مش عايز اكمل")) {
    const streak = Store.getStreak();
    if (streak >= 1) return txf(`إنت فعلاً مكمّل {0} يوم متتالي، متكسرش السلسلة دلوقتي. جرب تمرين خفيف اليوم بدل ما تسيبه خالص، أحسن من إنك توقف كليًا.`, [streak]);
    return tx("كل بطل بدأ بيوم واحد بس. مش لازم تمرين قوي، ابدأ بربع ساعة بسيطة وسجلها هنا، وهتلاقي نفسك عايز تكمل.");
  }

  if (text.includes("نوم") || text.includes("راحة") || text.includes("recovery")) {
    return tx("النوم مهم للاستشفاء — الجهات المتخصصة بتنصح البالغين بـ7 ساعات أو أكتر، وخلي بين كل تمرين لنفس العضلة يوم أو يومين راحة على الأقل عشان تسترجع صح.");
  }

  if (text.includes("حلل") || text.includes("تقدم") || text.includes("إحصائ") || text.includes("احصائ") || text.includes("analyze") || text.includes("progress") || text.includes("stats")) {
    const streak = Store.getStreak();
    const best = Store.getBestStreak();
    const tonnage = Math.round(Store.getTonnage(30));
    const top = Store.getStrengthProgress(1)[0];
    const bmi = Store.getBMI();
    // The suggestion card and the quick chip send this branch a translated
    // question, so an English account arrived here as "Analyze my progress" and
    // fell through to the generic help text. The keywords cover both languages.
    if (!streak && !best && !tonnage && !top) {
      return tx("لسه مفيش بيانات أحللها: مفيش تمرين ولا وزن مسجل. سجّل أول تمرين أو وزن من الصفحة الرئيسية وأنا أرجع أحلل تقدمك بالأرقام.");
    }
    let msg = txf(`ستريكك الحالي {0} يوم (أعلى رقم {1}). إجمالي الأوزان المرفوعة آخر 30 يوم: {2} كجم.`, [streak, best, fmt(tonnage)]);
    if (top) msg += txf(` أكتر تمرين تحسّن فيه: {0} ({1}{2}%).`, [top.name, top.pct > 0 ? "+" : "", top.pct]);
    if (bmi) msg += txf(` مؤشر كتلة جسمك حاليًا {0}.`, [bmi]);
    return msg;
  }

  if (text.includes("هدف")) {
    return { needsGoalPrompt: true };
  }

  if (text.includes("وزن")) {
    const diff = Store.getWeightDiffOverDays(7);
    if (diff) return txf(`وزنك اتغيّر {0}{1} كجم آخر أسبوع (من {2} لـ {3}). الوزن بيتذبذب من يوم ليوم بسبب المياه والملح والأكل، فبُص على متوسط كذا أسبوع مش على يوم واحد.`, [diff.diff > 0 ? "+" : "", diff.diff, diff.from, diff.to]);
    return tx("سجّل وزنك أكتر من مرة عشان أقدر أتابع تغيّره معاك.");
  }

  if (text.includes("انجاز") || text.includes("إنجاز") || text.includes("مستوى") || text.includes("لفل") || text.includes("level")) {
    const ach = Store.getAchievements();
    const unlocked = ach.filter((a) => a.unlocked).length;
    return txf(`فاتح {0} من {1} إنجاز لحد دلوقتي، وإنت في المستوى {2}. كمّل تسجيل تمارينك عشان تفتح الباقي.`, [unlocked, ach.length, profile.level]);
  }

  return pick([
    tx("تقدر تسألني عن: البرنامج، النصايح الغذائية، تحليل تقدمك، تعديل هدف الوزن، أو حتى ازاي تأدي تمرين معين."),
    tx("أنا هنا أساعدك في التمرين، الأكل، أو أي سؤال عن تقدمك — قولي محتاج إيه بالظبط؟"),
  ]);
}

/** Called after the async goal-weight dialog resolves, to produce the same text the original returned post-prompt(). */
export function resolveGoalAnswer(val) {
  const n = parseNumberInput(val);
  if (n != null) {
    Store.setGoalWeight(n);
    const warn = goalWeightWarning(n, Store.getProfile().heightCm);
    return txf(`تمام، هدفك الجديد هو {0} كجم. هتلاقيه محدث في الصفحة الرئيسية.`, [fmt(n)]) + (warn ? "\n\n" + warn : "");
  }
  return tx("محدّش أي تغيير في الهدف.");
}
