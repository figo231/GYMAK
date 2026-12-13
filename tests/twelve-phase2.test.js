import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createWorkoutSession, nextWorkoutSet, finishWorkoutSession, nextDayEligible } from "../src/lib/workoutSession";
import { addWater, dayKey, getWater, setWaterTotal } from "../src/lib/water/water";
import { createOtaFlow } from "../src/lib/update/otaFlow";
import { loadNote, saveNote, clearNote, MAX_NOTE } from "../src/lib/womenNote";

const dashboard = readFileSync("src/pages/Dashboard/Dashboard.jsx", "utf8");
const player = readFileSync("src/pages/Workout/WorkoutPlayer.jsx", "utf8");
const builder = readFileSync("src/pages/Programs/ProgramBuilder.jsx", "utf8");
const waterCard = readFileSync("src/pages/Dashboard/WaterCard.jsx", "utf8");
const prompt = readFileSync("src/components/NativeOtaPrompt.jsx", "utf8");
const womenNotes = readFileSync("src/components/WomenNotes.jsx", "utf8");

const today = "2026-12-13";
const at = (iso) => new Date(`${iso}T10:00:00`).getTime();

function fullSession(dateISO = today) {
  const s = createWorkoutSession({ id: "s", owner: "o", title: "Push", exercises: [{ id: "a", sets: 2, reps: 10 }], now: at(dateISO) });
  const one = nextWorkoutSet(s, { exerciseId: "a", requestId: "r1", weight: 30, reps: 10, now: at(dateISO) + 1000 });
  const two = nextWorkoutSet(one.session, { exerciseId: "a", requestId: "r2", weight: 30, reps: 10, now: at(dateISO) + 2000 });
  return finishWorkoutSession(two.session, at(dateISO) + 60000);
}
const rotation = { programId: "p", index: 0, count: 3, doneToday: false, restToday: false };

describe("next day button after a saved day", () => {
  it("is offered only for a complete session that belongs to today", () => {
    const done = fullSession();
    expect(nextDayEligible(done, { today, rotation })).toBe(true);
    // a session from another day never moves the program on its own
    expect(nextDayEligible(fullSession("2026-12-10"), { today, rotation })).toBe(false);
    // already counted as today's day
    expect(nextDayEligible(done, { today, rotation: { ...rotation, doneToday: true } })).toBe(false);
    // no program, nothing to move
    expect(nextDayEligible(done, { today, rotation: null })).toBe(false);
  });

  it("a partial session is never counted as a finished day", () => {
    const s = createWorkoutSession({ id: "s", owner: "o", title: "Push", exercises: [{ id: "a", sets: 3, reps: 10 }], now: at(today) });
    const one = nextWorkoutSet(s, { exerciseId: "a", requestId: "r1", weight: 30, reps: 10, now: at(today) + 1000 });
    const early = finishWorkoutSession(one.session, at(today) + 5000);
    expect(nextDayEligible(early, { today, rotation })).toBe(false);
    // an active session is not a finished day either
    expect(nextDayEligible(s, { today, rotation })).toBe(false);
  });

  it("the summary shows the button and nothing moves without it", () => {
    expect(player).toContain("nextDayEligible(session,{today:localISO(),rotation,now})");
    expect(player).toContain("Store.finishProgramDay();navigate('/exercises')");
    expect(player).toContain("تمرين جزئي: اليوم مش بيتحسب خلص.");
  });
});

describe("quick workout starts the session", () => {
  it("opens workout mode, resuming an open session instead of starting a second", () => {
    expect(dashboard).toContain('if (open?.status === "active") { navigate("/workout"); return; }');
    expect(dashboard).toContain("Store.startWorkoutSession(title, exercises);");
    expect(dashboard).not.toContain("navigate(`/exercise/${encodeURIComponent(picked[0].id)}`)");
  });
  it("a second session cannot be created while one is open", async () => {
    localStorage.clear();
    vi.resetModules();
    const S = (await import("../src/lib/store/gymakStore.js")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
    const ex = S.getExercises()[0];
    S.startWorkoutSession("تمرين سريع", [ex]);
    expect(() => S.startWorkoutSession("تمرين سريع", [ex])).toThrow("workout_already_active");
    expect(S.getWorkoutSession().status).toBe("active");
  });
});

describe("custom program: sets and reps per exercise, and reordering", () => {
  let S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore.js")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
  });

  it("stores the numbers the user typed and keeps them in the program days", () => {
    const ex = S.getExercises().slice(0, 2);
    const p = S.saveCustomProgram({
      name: "برنامجي",
      days: [{ title: "يوم 1", exerciseIds: [ex[1].id, ex[0].id], plan: { [ex[1].id]: { sets: 5, reps: 3 }, [ex[0].id]: { sets: 4, reps: 12 } } }],
    });
    const saved = S.getCustomPrograms().find((x) => x.id === p.id);
    expect(saved.days[0].exerciseIds).toEqual([ex[1].id, ex[0].id]);
    expect(saved.days[0].plan[ex[1].id]).toEqual({ sets: 5, reps: 3 });
    const days = S.getProgramDays(p.id);
    expect(days[0].exercises[0].sets).toBe(5);
    expect(days[0].exercises[0].reps).toBe(3);
    expect(days[0].exercises[1].sets).toBe(4);
    expect(days[0].exercises[1].reps).toBe(12);
  });

  it("clamps impossible numbers instead of storing them", () => {
    const ex = S.getExercises()[0];
    const p = S.saveCustomProgram({ name: "حدود", days: [{ title: "يوم 1", exerciseIds: [ex.id], plan: { [ex.id]: { sets: 40, reps: 500 } } }] });
    const plan = S.getCustomPrograms().find((x) => x.id === p.id).days[0].plan[ex.id];
    expect(plan).toEqual({ sets: 20, reps: 100 });
  });

  it("the builder has number inputs and move buttons per exercise", () => {
    expect(builder).toContain('value={p.sets}');
    expect(builder).toContain('value={p.reps}');
    expect(builder).toContain("moveExercise(i, id, -1)");
    expect(builder).toContain("moveExercise(i, id, 1)");
    expect(builder).toContain("عدد المجموعات من 1 لـ 20.");
  });
});

describe("water can be fixed for yesterday", () => {
  beforeEach(() => localStorage.clear());
  it("writes the day it was asked for, and leaves today alone", () => {
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    addWater(500, yesterday);
    expect(getWater(yesterday).ml).toBe(500);
    expect(getWater().ml).toBe(0);
    expect(setWaterTotal(1250, yesterday)).toBe(true);
    expect(getWater(yesterday).ml).toBe(1250);
    expect(getWater().ml).toBe(0);
  });
  it("the card switches between today and yesterday", () => {
    expect(waterCard).toContain('const date = sel === "yesterday" ? yesterdayKey : todayKey;');
    expect(waterCard).toContain("addWater(STEP,date)");
    expect(waterCard).toContain("setWaterTotal(v, date)");
    expect(waterCard).toContain("المياه امبارح");
  });
});

describe("download later stops the update before it starts", () => {
  function setup(p = {}) {
    let state;
    const d = { check: vi.fn(async () => ({ version: "web-3" })), stage: vi.fn(async () => true), isTraining: () => false, publish: (s) => { state = s; }, ...p };
    return { ...d, flow: createOtaFlow(d), state: () => state };
  }
  it("never downloads when the person already said later", async () => {
    const x = setup();
    x.flow.downloadLater();
    await x.flow.start();
    expect(x.stage).not.toHaveBeenCalled();
    expect(x.state().phase).toBe("idle");
  });
  it("stops a check that was already running", async () => {
    let done;
    const x = setup({ check: () => new Promise((r) => { done = r; }) });
    const p = x.flow.start();
    await Promise.resolve();
    x.flow.downloadLater();
    expect(x.state().phase).toBe("idle");
    done({ version: "web-3" });
    await p;
    expect(x.stage).not.toHaveBeenCalled();
    expect(x.state().phase).toBe("idle");
  });
  it("offers the choice on the launch screen", () => {
    expect(prompt).toContain("downloadOtaLater");
    expect(prompt).toContain("نزّله بعدين");
  });
});

describe("a private note for the women's section", () => {
  beforeEach(() => localStorage.clear());
  it("saves, reads back and clears, per account", () => {
    localStorage.setItem("gymak_local_data_owner_v1", "A");
    expect(saveNote("طاقة أقل أول يومين")).toBe("طاقة أقل أول يومين");
    expect(loadNote()).toBe("طاقة أقل أول يومين");
    localStorage.setItem("gymak_local_data_owner_v1", "B");
    expect(loadNote()).toBe("");
    localStorage.setItem("gymak_local_data_owner_v1", "A");
    expect(loadNote()).toBe("طاقة أقل أول يومين");
    expect(clearNote()).toBe(true);
    expect(loadNote()).toBe("");
  });
  it("keeps the note short and never predicts anything", () => {
    localStorage.setItem("gymak_local_data_owner_v1", "A");
    expect(saveNote("x".repeat(MAX_NOTE + 50)).length).toBe(MAX_NOTE);
    expect(womenNotes).toContain("saveNote(draft)");
    expect(womenNotes).toContain("clearNote()");
    expect(womenNotes).toContain("مفيش توقع للدورة ولا تغيير تلقائي في خطتك");
    // nothing in it calls a prediction helper or touches the plan
    expect(womenNotes).not.toMatch(/predict\w*\s*\(/);
    expect(womenNotes).not.toMatch(/Store\.(applyProgram|saveCustomProgram|setGoal)/);
  });
});
