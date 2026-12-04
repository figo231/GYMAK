// Goal modes: the one place that says how much a goal moves calories and protein.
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
export function kcalPerKg(gender) {
  return gender === "female" ? 29 : 32;
}

export function modeFor(key, gender) {
  const m = GOAL_MODES[key];
  return m && (!m.only || m.only === gender) ? m : null;
}
