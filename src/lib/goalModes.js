// Goal modes: the one place that says how much a goal moves calories and protein.
// Evidence notes (release 45), see docs/evidence-audit-45-sources.md:
// - Protein per kg (1.8 / 2.0 / 2.2 / 1.8): trials and meta-analyses support about 1.6 g/kg/day for gains
//   from resistance training (Morton 2018, https://pubmed.ncbi.nlm.nih.gov/28698222/) and 1.4 to 2.0 g/kg for
//   active people, higher end when cutting (ISSN position stand, https://pubmed.ncbi.nlm.nih.gov/28642676/).
//   The exact per-goal values here are practical defaults inside those ranges, not trial results.
// - The kcal offsets (+300, -400, -150, +150, -100) are practical defaults, not trial results. A -400 kcal/day
//   deficit is about 0.4 kg/week at the usual rule of thumb, inside the 0.5 to 1 lb/week range Mayo Clinic
//   gives for a 500 kcal/day cut (https://www.mayoclinic.org/healthy-lifestyle/weight-loss/in-depth/calories/art-20048065).
//   Individual results vary, so the copy tells people to check the trend over 2 to 3 weeks and adjust.
// The store uses it for the daily target and protein target, and the quick macro
// calculator uses the same numbers so the two can never disagree.
export const GOAL_MODES = {
  bulk: { label: "ضخامة", kcal: 300, protein: 1.8, tip: "فائض سعرات خفيف وبروتين كفاية. ركّز على زيادة الأوزان تدريجيًا." },
  cut: { label: "تنشيف", kcal: -400, protein: 2.0, tip: "عجز سعرات معقول وبروتين عالي عشان تحافظ على العضل." },
  tone: { label: "تشكيل", kcal: -150, protein: 1.8, only: "female", tip: "عجز بسيط وبروتين كفاية، مع تمارين مقاومة عشان الجسم يتشكّل من غير ما تخسّي بشكل زيادة." },
  glutes: { label: "بناء الأرداف", kcal: 150, protein: 1.8, only: "female", tip: "فائض بسيط وبروتين كفاية. ركّز على هيب ثراست وسكوات وزوّد الأوزان تدريجيًا." },
  recomp: { label: "نحت", kcal: -100, protein: 2.2, tip: "سعرات قريبة من احتياجك وبروتين عالي. حدّ أدنى من التغيّر في الوزن مع تحسّن الشكل." },
};

// The app's own rough energy factor: kcal per kg of body weight before the goal is applied.
// PRACTICAL DEFAULT, not a measured value. It stands in for a Mifflin-St Jeor estimate
// (https://pubmed.ncbi.nlm.nih.gov/2305711/) at light-to-moderate activity when age and height are not
// known here; real maintenance varies by roughly 10 to 20% between people of the same weight.
export function kcalPerKg(gender) {
  return gender === "female" ? 29 : 32;
}

// Lowest daily target the app will show, whatever the goal. PRACTICAL DEFAULT: the NHLBI guidelines
// describe low-calorie diets of 1,000 to 1,200 kcal/day for most women and 1,200 to 1,600 for men,
// for people under care (https://www.nhlbi.nih.gov/files/docs/guidelines/prctgd_c.pdf), and a very low
// calorie diet (about 800 kcal or less) is a clinically supervised treatment (NHS). The app is not that,
// so it stops at 1,200 (women) / 1,500 (men), the same lower limit the guided diet already uses for men.
export function calorieFloor(gender) {
  return gender === "female" ? 1200 : 1500;
}
export function applyCalorieFloor(kcal, gender) {
  return Math.max(Math.round(kcal), calorieFloor(gender));
}

export function modeFor(key, gender) {
  const m = GOAL_MODES[key];
  return m && (!m.only || m.only === gender) ? m : null;
}
