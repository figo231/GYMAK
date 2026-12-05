// English display overrides for built-in program templates. Raw Arabic stays
// in the store; applied at render time only when English is active.
import { isEn } from "./lang";
import { WOMEN_PROGRAMS_EN, WOMEN_TEMPLATES } from "../content/womenContent";
import { CARDIO_PROGRAMS_44_EN, CARDIO_TEMPLATES_44 } from "../content/cardioContent44";

const PROGRAMS_EN = {
  ...WOMEN_PROGRAMS_EN,
  ...CARDIO_PROGRAMS_44_EN,
  "arnold-split": { name: "Arnold Split", level: "Advanced", daysPerWeek: "6 days / week",
    dayChips: ["Chest & back", "Shoulders & arms", "Legs", "x2 repeat"],
    desc: "Arnold Schwarzenegger's classic split: each muscle trained twice a week at high volume. Best if you have training experience and can work out 6 days a week. Progression rule: when you reach the top of the rep range with 1 to 3 reps in reserve, add 2 to 10% weight." },
  "push-pull-legs": { name: "Push Pull Legs", level: "Intermediate", daysPerWeek: "5-6 days / week",
    dayChips: ["Push (chest/shoulders/triceps)", "Pull (back/biceps)", "Legs"],
    desc: "A popular, effective split that groups exercises by movement (push/pull/legs) instead of by muscle, giving better rest and frequency. Progression rule: when you reach the top of the rep range with 1 to 3 reps in reserve, add 2 to 10% weight." },
  "upper-lower": { name: "Upper Lower", level: "Intermediate", daysPerWeek: "4 days / week",
    dayChips: ["Upper 1", "Lower 1", "Upper 2", "Lower 2"],
    desc: "A simple split for limited time: just 4 days a week, balancing upper and lower body with enough rest. Progression rule: when you reach the top of the rep range with 1 to 3 reps in reserve, add 2 to 10% weight." },
  "anterior-posterior": { name: "Anterior / Posterior", level: "Intermediate", daysPerWeek: "4 days / week",
    dayChips: ["Anterior 1 (strength)", "Posterior 1 (strength)", "Anterior 2 (hypertrophy)", "Posterior 2 (hypertrophy)"],
    desc: "A front/back split: one day for the front of the body (quads, chest, front delts, biceps, abs) and one for the back (hamstrings, glutes, back, rear delts, triceps, calves). Every muscle is trained twice a week: once heavy, once with higher reps." },
  "anterior-posterior-6": { name: "Anterior / Posterior 6", level: "Advanced", daysPerWeek: "6 days / week",
    dayChips: ["Anterior 1 (strength)", "Posterior 1 (strength)", "Anterior 2 (hypertrophy)", "Posterior 2 (hypertrophy)", "Anterior 3 (machines & cables)", "Posterior 3 (machines & cables)"],
    desc: "The same front/back split over 6 days: every muscle is trained 3 times a week, once heavy, once for hypertrophy and once on machines and cables with lighter joint load. For experienced lifters who can commit to 6 days." },
  "glutes-tone": { name: "Glutes & Tone", level: "Beginner", daysPerWeek: "3 days / week",
    dayChips: ["Glutes & legs", "Upper & core", "Glutes & calves"],
    desc: "A program focused on glutes and legs, plus an upper-body and core day for balanced shaping." },
  "full-body": { name: "Full Body", level: "Beginner", daysPerWeek: "3 days / week",
    dayChips: ["Full body A", "Full body B", "Full body C"],
    desc: "The best pick if you're just starting out or short on time. Every session trains the whole body with basic compound moves. Progression rule: when you reach the top of the rep range with 1 to 3 reps in reserve, add 2 to 10% weight." },
  "strength-5x5": { name: "Strength 5x5", level: "Intermediate", daysPerWeek: "3 days / week",
    dayChips: ["Strength A", "Strength B", "Strength C"],
    desc: "A simple strength program: heavy basics (squat, bench, deadlift) with a small weight increase every session. Great for getting stronger fast." },
  "fat-loss": { name: "Fat Loss & Burn", level: "Beginner", daysPerWeek: "4 days / week",
    dayChips: ["Full body 1", "Full body 2", "Full body 3", "Full body 4"],
    desc: "Full-body compound training 4 days a week to keep your muscle while you eat in a deficit. Ab work does not burn belly fat specifically, so core here is one exercise a day. Pair with a small calorie deficit and daily walking to see results. Progression rule: when you reach the top of the rep range with 1 to 3 reps in reserve, add 2 to 10% weight." },
};

export function programDisplay(p) {
  if (!p || !isEn()) return p;
  const en = PROGRAMS_EN[p.id];
  return en ? { ...p, ...en } : p;
}

// Arabic program-day/chip title -> English (applied to stored active-program
// day titles at display time).
const DAY_TITLE_EN = {};
for (const en of Object.values(PROGRAMS_EN)) for (const chip of en.dayChips) DAY_TITLE_EN[chip] = chip;
const DAY_TITLE_AR = {
  "صدر وظهر": "Chest & back", "أكتاف وذراعين": "Shoulders & arms", "أرجل": "Legs", "×2 تكرار": "x2 repeat",
  "صدر وظهر 2": "Chest & back 2", "أكتاف وذراعين 2": "Shoulders & arms 2", "أرجل 2": "Legs 2",
  "دفع 2 (صدر/أكتاف/ترايسبس)": "Push 2 (chest/shoulders/triceps)", "سحب 2 (ظهر/بايسبس)": "Pull 2 (back/biceps)",
  "دفع (صدر/أكتاف/ترايسبس)": "Push (chest/shoulders/triceps)", "سحب (ظهر/بايسبس)": "Pull (back/biceps)",
  "علوي 1": "Upper 1", "سفلي 1": "Lower 1", "علوي 2": "Upper 2", "سفلي 2": "Lower 2",
  "أمامي 1 (قوة)": "Anterior 1 (strength)", "خلفي 1 (قوة)": "Posterior 1 (strength)", "أمامي 2 (تضخيم)": "Anterior 2 (hypertrophy)", "خلفي 2 (تضخيم)": "Posterior 2 (hypertrophy)", "أمامي 3 (أجهزة وكابل)": "Anterior 3 (machines & cables)", "خلفي 3 (أجهزة وكابل)": "Posterior 3 (machines & cables)",
  "Anterior 1 (قوة)": "Anterior 1 (strength)", "Posterior 1 (قوة)": "Posterior 1 (strength)", "Anterior 2 (تضخيم)": "Anterior 2 (hypertrophy)", "Posterior 2 (تضخيم)": "Posterior 2 (hypertrophy)", "Anterior 3 (أجهزة وكابل)": "Anterior 3 (machines & cables)", "Posterior 3 (أجهزة وكابل)": "Posterior 3 (machines & cables)",
  "أرداف وأرجل": "Glutes & legs", "علوي وكور": "Upper & core", "أرداف وسمانة": "Glutes & calves",
  "جسم كامل A": "Full body A", "جسم كامل B": "Full body B", "جسم كامل C": "Full body C",
  "قوة A": "Strength A", "قوة B": "Strength B", "قوة C": "Strength C",
  "جسم كامل 1": "Full body 1", "جسم كامل 2": "Full body 2", "جسم كامل 3": "Full body 3", "كور وتحمل": "Core & conditioning", "جسم كامل 4": "Full body 4",
};
export function dayTitleEn(title) {
  if (!isEn() || !title) return title;
  return DAY_TITLE_AR[title] || title;
}

// Translate the new program day titles without changing saved schedules.
for (const [id, days] of Object.entries(WOMEN_TEMPLATES)) {
  days.forEach((day, i) => { DAY_TITLE_AR[day.title] = WOMEN_PROGRAMS_EN[id].dayChips[i]; });
}
for (const [id, days] of Object.entries(CARDIO_TEMPLATES_44)) {
  days.forEach((day, i) => { DAY_TITLE_AR[day.title] = CARDIO_PROGRAMS_44_EN[id].dayChips[i]; });
}
