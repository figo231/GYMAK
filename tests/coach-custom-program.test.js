import { describe, it, expect, beforeEach } from "vitest";
import Store from "../src/lib/store/gymakStore";
import { programSnapshot, importPlan } from "../src/lib/coach/programSnapshot";
import { importCoachProgram, assignmentPayload, isProgramAvailable } from "../src/lib/coach/coachProgramImport";

// A coach's custom program lives on the coach's device. These tests cover the
// two halves of sending it: what the coach's app puts in the assignment row, and
// what the trainee's app does with that copy when it arrives.

const day = (title, ids, plan = {}) => ({ title, exerciseIds: ids, plan });
const coachProgram = () => ({
  name: "برنامج المدرب",
  days: [
    day("يوم أ", ["squat-barbell", "bench-press-barbell"], { "squat-barbell": { sets: 5, reps: 5 } }),
    day("يوم ب", ["deadlift"], { deadlift: { sets: 3, reps: 3 } }),
  ],
});

beforeEach(() => { localStorage.clear(); Store.invalidateCache(); });

describe("what a coach's app sends", () => {
  it("a custom program travels with its body, a built-in program sends only its id", () => {
    const p = Store.saveCustomProgram(coachProgram());
    const custom = assignmentPayload(p.id);
    expect(custom.programId).toBe(p.id);
    expect(custom.program.name).toBe("برنامج المدرب");
    expect(custom.program.days.map((d) => d.exerciseIds)).toEqual([["squat-barbell", "bench-press-barbell"], ["deadlift"]]);
    expect(custom.program.days[0].plan["squat-barbell"]).toEqual({ sets: 5, reps: 5 });

    const builtIn = assignmentPayload("strength-5x5");
    expect(builtIn).toEqual({ programId: "strength-5x5", program: null });
  });

  it("the snapshot carries nothing but name, days, exercise ids and sets/reps", () => {
    const snap = programSnapshot({ name: "  برنامج  ", ownerId: "secret", days: [{ title: " d ", exerciseIds: ["squat-barbell"], plan: { "squat-barbell": { sets: 4, reps: 8, note: "x" } }, extra: 1 }] });
    expect(Object.keys(snap).sort()).toEqual(["days", "name"]);
    expect(Object.keys(snap.days[0]).sort()).toEqual(["exerciseIds", "plan", "title"]);
    expect(snap.days[0].plan["squat-barbell"]).toEqual({ sets: 4, reps: 8 });
  });

  it("refuses a body it cannot send instead of sending a broken one", () => {
    expect(programSnapshot(null)).toBe(null);
    expect(programSnapshot({ name: "  ", days: [day("d", ["squat-barbell"])] })).toBe(null);
    expect(programSnapshot({ name: "x", days: [] })).toBe(null);
    expect(programSnapshot({ name: "x", days: [day("d", ["../../etc/passwd"])] })).toBe(null);
    expect(programSnapshot({ name: "x", days: [day("d", [])] })).toBe(null);
  });

  it("keeps the app's own limits: 7 days, 15 exercises a day, clamped sets and reps", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `ex-${i}`);
    const snap = programSnapshot({ name: "x", days: Array.from({ length: 9 }, (_, i) => day(`d${i}`, ids, { "ex-0": { sets: 999, reps: 0 } })) });
    expect(snap.days).toHaveLength(7);
    expect(snap.days[0].exerciseIds).toHaveLength(15);
    expect(snap.days[0].plan["ex-0"]).toEqual({ sets: 20, reps: 1 });
  });
});

describe("what the trainee's app keeps", () => {
  it("imports the coach's program under the same id, then it applies like any program", () => {
    const p = Store.saveCustomProgram(coachProgram());
    const assignment = { program_id: p.id, coach_email: "coach@example.com", program: assignmentPayload(p.id).program };
    localStorage.clear();
    Store.invalidateCache(); // a different device: nothing of the coach's here

    expect(isProgramAvailable(assignment.program_id)).toBe(false);
    const res = importCoachProgram(assignment);
    expect(res).toEqual({ status: "imported", dropped: 0, droppedDays: 0 });

    const imported = Store.getPrograms().find((x) => x.id === assignment.program_id);
    expect(imported.name).toBe("برنامج المدرب");
    expect(Store.getProgramDays(assignment.program_id).map((d) => d.title)).toEqual(["يوم أ", "يوم ب"]);
    expect(Store.getProgramDays(assignment.program_id)[0].exercises.map((e) => e.id)).toEqual(["squat-barbell", "bench-press-barbell"]);

    Store.applyProgram(assignment.program_id);
    expect(Store.getActiveProgram().id).toBe(assignment.program_id);
    expect(Store.getProgramDays(Store.getActiveProgram().id)[0].exercises[0].sets).toBe(5);
  });

  it("imports once: a second visit and a re-send leave the trainee's copy alone", () => {
    const p = Store.saveCustomProgram(coachProgram());
    const assignment = { program_id: p.id, program: assignmentPayload(p.id).program };
    localStorage.clear();
    Store.invalidateCache();

    expect(importCoachProgram(assignment).status).toBe("imported");
    expect(Store.getCustomPrograms()).toHaveLength(1);
    expect(importCoachProgram(assignment)).toEqual({ status: "present", dropped: 0, droppedDays: 0 });
    expect(Store.getCustomPrograms()).toHaveLength(1);
    expect(Store.getCustomPrograms()[0].name).toBe("برنامج المدرب");
  });

  it("counts every exercise it had to leave out, and drops a day left with nothing", () => {
    const snapshot = programSnapshot({
      name: "x",
      days: [
        day("يوم أ", ["squat-barbell", "coach-only-move"]),
        day("يوم ب", ["coach-only-move-2"]),
      ],
    });
    const res = importCoachProgram({ program_id: "custom-abc", program: snapshot });
    expect(res).toEqual({ status: "imported", dropped: 2, droppedDays: 1 });
    expect(Store.getProgramDays("custom-abc").map((d) => d.title)).toEqual(["يوم أ"]);
    expect(Store.getProgramDays("custom-abc")[0].exercises.map((e) => e.id)).toEqual(["squat-barbell"]);
  });

  it("says so instead of pretending when nothing can be imported", () => {
    const snapshot = programSnapshot({ name: "x", days: [day("d", ["coach-only-move"])] });
    const res = importCoachProgram({ program_id: "custom-none", program: snapshot });
    expect(res.status).toBe("failed");
    expect(res.reason).toBe("no_days");
    expect(Store.getPrograms().some((p) => p.id === "custom-none")).toBe(false);
  });

  it("reports the 10-program limit as a failure, not as success", () => {
    for (let i = 0; i < 10; i++) Store.saveCustomProgram({ name: "p" + i, days: [day("d", ["squat-barbell"])] });
    const snapshot = programSnapshot(coachProgram());
    const res = importCoachProgram({ program_id: "custom-limit", program: snapshot });
    expect(res.status).toBe("failed");
    expect(res.reason).toBe("store");
    expect(res.message).toContain("10");
    expect(Store.getPrograms().some((p) => p.id === "custom-limit")).toBe(false);
  });

  it("keeps only exercises this trainee can see, and counts the rest, for either gender", () => {
    // The two libraries are separate: a women's exercise and a men's exercise
    // never both show for the same trainee, so a coach's program crosses the
    // line in exactly one direction and the count says how many moves that was.
    const snapshot = programSnapshot({ name: "x", days: [day("d", ["squat-barbell", "w-hip-thrust"])] });

    Store.setGender("female");
    const female = importCoachProgram({ program_id: "custom-f", program: snapshot });
    expect(female.dropped).toBe(1);
    expect(Store.getProgramDays("custom-f")[0].exercises.map((e) => e.id)).toEqual(["w-hip-thrust"]);

    Store.setGender("male");
    const male = importCoachProgram({ program_id: "custom-m", program: snapshot });
    expect(male.dropped).toBe(1);
    expect(Store.getProgramDays("custom-m")[0].exercises.map((e) => e.id)).toEqual(["squat-barbell"]);
  });

  it("does nothing at all for a built-in program", () => {
    expect(importCoachProgram({ program_id: "strength-5x5", program: null })).toEqual({ status: "none", dropped: 0, droppedDays: 0 });
    expect(importCoachProgram(null)).toEqual({ status: "none", dropped: 0, droppedDays: 0 });
    expect(Store.getCustomPrograms()).toHaveLength(0);
  });

  it("importPlan is the same rules the store applies, so nothing is saved that would not render", () => {
    const plan = importPlan(programSnapshot(coachProgram()), new Set(["squat-barbell", "deadlift"]));
    expect(plan.dropped).toBe(1);
    expect(plan.days[0].exerciseIds).toEqual(["squat-barbell"]);
    expect(plan.days[0].plan).toEqual({ "squat-barbell": { sets: 5, reps: 5 } });
  });
});

describe("saving a program with a given id", () => {
  it("keeps the id when it is free, so the rest of the app can point at it", () => {
    const p = Store.saveCustomProgram({ id: "custom-from-coach", name: "x", days: [day("d", ["squat-barbell"])] });
    expect(p.id).toBe("custom-from-coach");
    expect(Store.getPrograms().some((x) => x.id === "custom-from-coach")).toBe(true);
  });

  it("never takes over a built-in program's id", () => {
    const p = Store.saveCustomProgram({ id: "strength-5x5", name: "x", days: [day("d", ["squat-barbell"])] });
    expect(p.id).not.toBe("strength-5x5");
    expect(Store.getProgramDays("strength-5x5").length).toBeGreaterThan(0);
  });

  it("still edits in place when the id is already the user's own", () => {
    const p = Store.saveCustomProgram({ name: "a", days: [day("d", ["squat-barbell"])] });
    const p2 = Store.saveCustomProgram({ id: p.id, name: "b", days: [day("d2", ["deadlift"])] });
    expect(p2.id).toBe(p.id);
    expect(Store.getCustomPrograms()).toHaveLength(1);
  });
});
