import { describe, it, expect, beforeEach } from "vitest";
import Store from "../src/lib/store/gymakStore";

const day = (title, ids) => ({ title, exerciseIds: ids });
describe("custom programs", () => {
  beforeEach(() => { localStorage.clear(); Store.invalidateCache(); });
  it("saves a program, lists it and resolves its days to real exercises", () => {
    const p = Store.saveCustomProgram({ name: "برنامجي", days: [day("يوم أ", ["squat-barbell", "bench-press-barbell"]), day("يوم ب", ["deadlift"])] });
    expect(p.custom).toBe(true);
    expect(Store.getPrograms().some((x) => x.id === p.id)).toBe(true);
    const days = Store.getProgramDays(p.id);
    expect(days.map((d) => d.title)).toEqual(["يوم أ", "يوم ب"]);
    expect(days[0].exercises.map((e) => e.id)).toEqual(["squat-barbell", "bench-press-barbell"]);
    expect(days[1].exercises[0].name.length).toBeGreaterThan(2);
  });
  it("applies it as the active program and keeps sets and reps", () => {
    const p = Store.saveCustomProgram({ name: "x", days: [{ title: "d", exerciseIds: ["squat-barbell"], plan: { "squat-barbell": { sets: 5, reps: 3 } } }] });
    Store.applyProgram(p.id);
    expect(Store.getActiveProgram().id).toBe(p.id);
    const ex = Store.getProgramDays(p.id)[0].exercises[0];
    expect(ex.sets).toBe(5);
    expect(ex.reps).toBe(3);
  });
  it("edits in place and deletes, clearing it from the active slot", () => {
    const p = Store.saveCustomProgram({ name: "a", days: [day("d", ["squat-barbell"])] });
    const p2 = Store.saveCustomProgram({ id: p.id, name: "b", days: [day("d2", ["deadlift"])] });
    expect(p2.id).toBe(p.id);
    expect(Store.getCustomPrograms()).toHaveLength(1);
    expect(Store.getCustomPrograms()[0].name).toBe("b");
    Store.applyProgram(p.id);
    expect(Store.deleteCustomProgram(p.id)).toBe(true);
    expect(Store.getActiveProgram()).toBe(null);
    expect(Store.getPrograms().some((x) => x.id === p.id)).toBe(false);
  });
  it("rejects empty names, empty days, unknown exercises and too many programs", () => {
    expect(() => Store.saveCustomProgram({ name: "  ", days: [day("d", ["squat-barbell"])] })).toThrow();
    expect(() => Store.saveCustomProgram({ name: "a", days: [] })).toThrow();
    expect(() => Store.saveCustomProgram({ name: "a", days: [day("d", ["nope-not-real"])] })).toThrow();
    for (let i = 0; i < 10; i++) Store.saveCustomProgram({ name: "p" + i, days: [day("d", ["squat-barbell"])] });
    expect(() => Store.saveCustomProgram({ name: "extra", days: [day("d", ["squat-barbell"])] })).toThrow();
  });
  it("built-in programs are untouched", () => {
    const before = Store.getPrograms().filter((p) => !p.custom).length;
    Store.saveCustomProgram({ name: "a", days: [day("d", ["squat-barbell"])] });
    expect(Store.getPrograms().filter((p) => !p.custom).length).toBe(before);
    expect(Store.getProgramDays("strength-5x5").length).toBeGreaterThan(0);
  });
  it("survives a reload of the saved state", () => {
    const p = Store.saveCustomProgram({ name: "a", days: [day("d", ["squat-barbell"])] });
    Store.invalidateCache();
    expect(Store.getPrograms().some((x) => x.id === p.id)).toBe(true);
  });
});
