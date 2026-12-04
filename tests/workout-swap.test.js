import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { createElement } from "react";
import { createWorkoutSession, swapWorkoutExercise, nextWorkoutSet, selectWorkoutExercise } from "../src/lib/workoutSession";

const mk = () => createWorkoutSession({ id: "s", owner: "o", title: "Push", exercises: [{ id: "a", name: "A", sets: 3, reps: 10 }, { id: "b", name: "B", sets: 2, reps: 8 }], now: 1000 });

describe("swap an exercise mid-workout", () => {
  it("replaces only that slot and keeps the pointer and the other exercises", () => {
    const s = selectWorkoutExercise(mk(), 1);
    const next = swapWorkoutExercise(s, 0, { id: "c", name: "C", sets: 4, reps: 12, unit: "reps" }, 2000);
    expect(next.exercises[0]).toEqual({ id: "c", name: "C", sets: 4, reps: 12, unit: "reps", completed: [] });
    expect(next.exercises[1]).toEqual(s.exercises[1]);
    expect(next.cursor).toBe(1);
    expect(next.updatedAt).toBe(2000);
    expect(s.exercises[0].id).toBe("a");
  });

  it("keeps logged sets on the other exercises and refuses to swap one that already has sets", () => {
    const logged = nextWorkoutSet(mk(), { exerciseId: "a", requestId: "r1", weight: 30, reps: 10, now: 1500 }).session;
    const next = swapWorkoutExercise(logged, 1, { id: "c", name: "C", sets: 2, reps: 8 });
    expect(next.exercises[0].completed).toHaveLength(1);
    expect(next.exercises[1].id).toBe("c");
    expect(() => swapWorkoutExercise(logged, 0, { id: "c", name: "C", sets: 2, reps: 8 })).toThrow("workout_exercise_has_sets");
  });

  it("rejects duplicates, unknown targets, bad indexes and a finished session", () => {
    const s = mk();
    expect(() => swapWorkoutExercise(s, 0, { id: "b", name: "B" })).toThrow("workout_exercise_duplicate");
    expect(() => swapWorkoutExercise(s, 0, null)).toThrow("invalid_workout_exercise");
    expect(() => swapWorkoutExercise(s, 2, { id: "c", name: "C" })).toThrow("invalid_workout_exercise");
    expect(() => swapWorkoutExercise({ ...s, status: "completed" }, 0, { id: "c", name: "C" })).toThrow("workout_not_active");
    expect(swapWorkoutExercise(s, 0, { id: "a", name: "A" })).toBe(s);
  });
});

describe("Store swap keeps the session valid and durable", () => {
  let S;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
  });

  const pair = () => {
    const all = S.getExercises();
    const a = all.find((e) => all.some((o) => o.id !== e.id && o.muscle === e.muscle && o.name !== e.name));
    const b = all.find((o) => o.id !== a.id && o.muscle === a.muscle && o.name !== a.name);
    return [a, b];
  };

  it("swaps through the store, survives a reload and leaves no duplicate ids", () => {
    const [a, b] = pair();
    const s = S.startWorkoutSession("Workout", [a]);
    const after = S.swapWorkoutExercise(s.id, 0, b.id);
    expect(after.exercises[0].id).toBe(b.id);
    expect(new Set(after.exercises.map((e) => e.id)).size).toBe(after.exercises.length);
    S.invalidateCache();
    expect(S.getWorkoutSession().exercises[0].id).toBe(b.id);
  });

  it("refuses to swap an exercise that already has logged sets", () => {
    const [a, b] = pair();
    const s = S.startWorkoutSession("Workout", [a]);
    S.logWorkoutSet(s.id, a.id, "r1", 20, 10);
    expect(() => S.swapWorkoutExercise(s.id, 0, b.id)).toThrow("workout_exercise_has_sets");
    expect(S.getWorkoutSession().exercises[0].id).toBe(a.id);
    expect(S.getExerciseLogs(a.id)).toHaveLength(1);
  });

  it("rejects an exercise that is not in the library and a stale session id", () => {
    const [a, b] = pair();
    const s = S.startWorkoutSession("Workout", [a]);
    expect(() => S.swapWorkoutExercise(s.id, 0, "no-such-exercise")).toThrow("workout_exercise_unknown");
    expect(() => S.swapWorkoutExercise("other-session", 0, b.id)).toThrow("workout_session_changed");
  });
});

describe("Workout player swap UI", () => {
  let container, root, S, a;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    S = (await import("../src/lib/store/gymakStore")).default;
    S.resetAllData();
    localStorage.setItem("gymak_local_data_owner_v1", "owner");
    const all = S.getExercises();
    a = all.find((e) => all.some((o) => o.id !== e.id && o.muscle === e.muscle && o.name !== e.name));
    S.startWorkoutSession("Workout", [a]);
    container = document.createElement("div");
    document.body.appendChild(container);
  });
  afterEach(() => { act(() => root.unmount()); container.remove(); });

  it("offers same-muscle alternatives and replaces the exercise in place", async () => {
    const { default: WorkoutPlayer } = await import("../src/pages/Workout/WorkoutPlayer.jsx");
    const { MemoryRouter } = await import("react-router-dom");
    const { I18nProvider } = await import("../src/hooks/useI18n.jsx");
    const { ToastProvider } = await import("../src/hooks/useToast.jsx");
    root = createRoot(container);
    await act(async () => {
      root.render(createElement(MemoryRouter, null,
        createElement(I18nProvider, null,
          createElement(ToastProvider, null, createElement(WorkoutPlayer)))));
    });
    const swapButton = [...container.querySelectorAll("button")].find((x) => /بدّل التمرين|Swap this exercise/.test(x.textContent));
    expect(swapButton).toBeTruthy();
    await act(async () => { swapButton.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    const choices = [...container.querySelectorAll(".wp-swap button")].filter((x) => !/إلغاء|Cancel/.test(x.textContent));
    expect(choices.length).toBeGreaterThan(0);
    const picked = choices[0];
    const pickedName = picked.querySelector("b").textContent;
    expect(pickedName).not.toBe(a.name);
    await act(async () => { picked.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(container.querySelector(".wp-exercise-title h3").textContent).toBe(pickedName);
    const session = S.getWorkoutSession();
    expect(session.exercises[0].name).toBe(pickedName);
    expect(session.exercises[0].id).not.toBe(a.id);
    expect(container.querySelector(".wp-swap")).toBeNull();
  });
});
