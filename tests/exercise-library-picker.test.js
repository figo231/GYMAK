import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

// A fake exercise_favorites table. `withHidden` models a database that has
// migration 0084 applied; false models an older database where the column is
// missing, which must fall back to the old favourites-only behaviour.
const remote = vi.hoisted(() => ({ row: null, withHidden: true, failAll: false }));

vi.mock("../src/lib/supabaseClient", () => {
  const missingColumn = { code: "42703", message: 'column "hidden_ids" does not exist' };
  const q = () => {
    const api = {
      select: (cols) => {
        api._cols = String(cols || "");
        return api;
      },
      eq: () => api,
      maybeSingle: async () => {
        if (remote.failAll) return { data: null, error: { message: "relation does not exist" } };
        if (!remote.withHidden && api._cols.includes("hidden_ids")) return { data: null, error: missingColumn };
        return { data: remote.row, error: null };
      },
      upsert: async (row) => {
        if (remote.failAll) return { error: { message: "nope" } };
        if (!remote.withHidden && "hidden_ids" in row) return { error: missingColumn };
        remote.row = { exercise_ids: row.exercise_ids, hidden_ids: row.hidden_ids, updated_ms: row.updated_ms };
        return { error: null };
      },
    };
    return api;
  };
  return { supabase: { from: () => q() } };
});

import Store from "../src/lib/store/gymakStore";
import { pushFavorites, pullFavorites } from "../src/lib/sync/domains";
import { hiddenCount, isHidden, setHidden } from "../src/lib/exerciseHidden";
import { SORTS, muscleFilters } from "../src/pages/Exercises/exerciseFilters";

const owner = "00000000-0000-4000-8000-000000000001";
const picker = readFileSync("src/pages/Exercises/ExercisePicker.jsx", "utf8");
const hiddenScreen = readFileSync("src/pages/Exercises/HiddenExercises.jsx", "utf8");
const library = readFileSync("src/pages/Exercises/Exercises.jsx", "utf8");
const card = readFileSync("src/pages/Exercises/ExerciseCard.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");
const migration = readFileSync("supabase/migrations/0084_exercise_hidden_ids.sql", "utf8");

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", owner);
  remote.row = null;
  remote.withHidden = true;
  remote.failAll = false;
  Store.invalidateCache();
  Store.resetAllData();
});

describe("hiding an exercise", () => {
  it("takes it out of the library and keeps it in the catalogue", () => {
    const id = "goblet-squat";
    expect(Store.getExercises().some((e) => e.id === id)).toBe(true);
    Store.setExerciseHidden(id, true);
    expect(Store.getExercises().some((e) => e.id === id)).toBe(false);
    expect(Store.getExercises({ includeHidden: true }).some((e) => e.id === id)).toBe(true);
    expect(Store.getHiddenExerciseIds()).toEqual([id]);
    expect(Store.getHiddenExercises().map((e) => e.id)).toEqual([id]);
    expect(isHidden(id)).toBe(true);
    expect(hiddenCount()).toBe(1);
  });

  it("restores one exercise, and restores them all", () => {
    Store.setExerciseHidden("goblet-squat", true);
    Store.setExerciseHidden("bench-press-barbell", true);
    expect(Store.getExercises().some((e) => e.id === "goblet-squat")).toBe(false);
    Store.setExerciseHidden("goblet-squat", false);
    expect(Store.getExercises().some((e) => e.id === "goblet-squat")).toBe(true);
    expect(Store.restoreAllHiddenExercises()).toBe(1);
    expect(Store.getHiddenExerciseIds()).toEqual([]);
    expect(Store.getExercises().some((e) => e.id === "bench-press-barbell")).toBe(true);
  });

  it("is not a delete: deletedExerciseIds is untouched by hiding", () => {
    Store.setExerciseHidden("goblet-squat", true);
    expect(Store.getDeletedExerciseIds()).toEqual([]);
    Store.setExerciseHidden("goblet-squat", false);
    expect(Store.getDeletedExerciseIds()).toEqual([]);
  });

  it("drops the stale hidden entry when the exercise is deleted, and re-adding unhides it", () => {
    Store.setExerciseHidden("my-move", true);
    const ex = Store.addExercise({ name: "My move", muscle: "chest", sets: 3, reps: 10 });
    expect(Store.isExerciseHidden(ex.id)).toBe(false);
    Store.setExerciseHidden(ex.id, true);
    Store.deleteExercise(ex.id);
    expect(Store.getHiddenExerciseIds()).not.toContain(ex.id);
  });

  it("leaves the deleted-tombstone path exactly as it was", () => {
    // applyProgram still un-tombstones an exercise its days call for.
    Store.deleteExercise("goblet-squat");
    expect(Store.getDeletedExerciseIds()).toContain("goblet-squat");
    Store.applyProgram("full-body");
    expect(Store.getDeletedExerciseIds()).not.toContain("goblet-squat");
    expect(Store.getExercises().some((e) => e.id === "goblet-squat")).toBe(true);
    // Hiding writes no tombstone, so nothing is left to un-tombstone.
    Store.setExerciseHidden("goblet-squat", true);
    expect(Store.getDeletedExerciseIds()).toEqual([]);
    Store.applyProgram("full-body");
    expect(Store.isExerciseHidden("goblet-squat")).toBe(true);
    expect(Store.getProgramDays("full-body").flatMap((d) => d.exercises.map((e) => e.id))).toContain("goblet-squat");
  });
});

describe("a program that includes a hidden exercise keeps working", () => {
  it("keeps the exercise in the program, the day and a started workout", () => {
    Store.applyProgram("full-body");
    const day = Store.getProgramDays("full-body")[0];
    const target = day.exercises[0].id;
    Store.setExerciseHidden(target, true);
    expect(Store.getExercises().some((e) => e.id === target)).toBe(false);
    expect(Store.getProgramExerciseIds("full-body").has(target)).toBe(true);
    expect(Store.getProgramDays("full-body")[0].exercises.some((e) => e.id === target)).toBe(true);
    const session = Store.startWorkoutSession("جسم كامل A", Store.getProgramDays("full-body")[0].exercises);
    expect(session.exercises.some((e) => e.id === target)).toBe(true);
    expect(Store.getExerciseById(target)?.id).toBe(target);
  });

  it("survives applying a program while the exercise is hidden", () => {
    Store.setExerciseHidden("hack-squat", true);
    Store.applyProgram("arnold-split");
    const ids = Store.getProgramDays("arnold-split").flatMap((d) => d.exercises.map((e) => e.id));
    expect(ids).toContain("hack-squat");
    expect(Store.getExercises().some((e) => e.id === "hack-squat")).toBe(false);
  });
});

describe("hidden list sync (same row as favourites)", () => {
  it("pushes hidden_ids with the favourites", async () => {
    Store.toggleFavorite("ex-fav");
    Store.setExerciseHidden("goblet-squat", true);
    await pushFavorites("u1");
    expect(remote.row.exercise_ids).toContain("ex-fav");
    expect(remote.row.hidden_ids).toEqual(["goblet-squat"]);
  });

  it("pulls a newer row into both lists", async () => {
    remote.row = { exercise_ids: ["remote-fav"], hidden_ids: ["bench-press-barbell"], updated_ms: Date.now() + 100000 };
    await pullFavorites("u1");
    expect(Store.getFavoriteIds()).toEqual(["remote-fav"]);
    expect(Store.getHiddenExerciseIds()).toEqual(["bench-press-barbell"]);
    expect(Store.getExercises().some((e) => e.id === "bench-press-barbell")).toBe(false);
  });

  it("keeps this device's hidden list when the remote row predates the column", async () => {
    Store.setExerciseHidden("goblet-squat", true);
    remote.row = { exercise_ids: ["remote-fav"], updated_ms: Date.now() + 100000 };
    await pullFavorites("u1");
    expect(Store.getFavoriteIds()).toEqual(["remote-fav"]);
    expect(Store.getHiddenExerciseIds()).toEqual(["goblet-squat"]);
  });

  it("still syncs favourites on a database without the new column", async () => {
    remote.withHidden = false;
    Store.toggleFavorite("legacy-fav");
    Store.setExerciseHidden("goblet-squat", true);
    await expect(pushFavorites("u1")).resolves.toEqual({ dropped: 0 });
    expect(remote.row.exercise_ids).toContain("legacy-fav");
    remote.row = { exercise_ids: ["other-device"], updated_ms: Date.now() + 100000 };
    await expect(pullFavorites("u1")).resolves.toEqual({ dropped: 0 });
    expect(Store.getFavoriteIds()).toEqual(["other-device"]);
  });

  it("rejects a malformed hidden list instead of applying it", async () => {
    remote.row = { exercise_ids: ["a"], hidden_ids: [123], updated_ms: Date.now() + 1000 };
    const r = await pullFavorites("u1");
    expect(r.dropped).toBe(1);
    expect(Store.getHiddenExerciseIds()).toEqual([]);
  });

  it("survives a missing table", async () => {
    remote.failAll = true;
    Store.setExerciseHidden("goblet-squat", true);
    await expect(pushFavorites("u1")).resolves.toEqual({ dropped: 0 });
    await expect(pullFavorites("u1")).resolves.toEqual({ dropped: 0 });
    expect(Store.getHiddenExerciseIds()).toEqual(["goblet-squat"]);
  });
});

describe("the migration is additive only", () => {
  it("adds one nullable-defaulted column and touches nothing else", () => {
    expect(migration).toContain("add column if not exists hidden_ids text[] not null default '{}'::text[]");
    expect(migration).not.toMatch(/drop\s+table/i);
    expect(migration).not.toMatch(/delete\s+from/i);
    expect(migration).not.toMatch(/drop\s+column/i);
    expect(migration).not.toMatch(/update\s+public\./i);
  });
});

describe("screens", () => {
  it("both screens exist, are routed, and reuse the shared filters and cards", () => {
    expect(router).toContain('path: "/exercises/picker"');
    expect(router).toContain('path: "/exercises/hidden"');
    expect(picker).toContain('import ExerciseCard from "./ExerciseCard"');
    expect(picker).toContain('import { SORTS, muscleFilters } from "./exerciseFilters"');
    expect(hiddenScreen).toContain('import ExerciseCard from "./ExerciseCard"');
    expect(hiddenScreen).toContain("onToggleHidden={restore}");
    expect(picker).toContain("Store.getExercises({ includeHidden: true })");
    expect(library).toContain('to="/exercises/picker"');
    expect(library).toContain('to="/exercises/hidden"');
    expect(muscleFilters(false).map((f) => f.m)).toEqual(["all", "chest", "back", "shoulders", "legs", "arms", "core", "cardio"]);
    expect(muscleFilters(true).some((f) => f.m === "glutes")).toBe(true);
    expect(SORTS.map((s) => s.k)).toEqual(["default", "alpha", "recent"]);
  });

  it("the card grows a hide/restore action only when asked for", () => {
    expect(card).toContain("onToggleHidden");
    expect(card).toContain("رجّع {0} لمكتبتك");
    expect(card).toContain("شيل {0} من مكتبتك من غير حذف");
    expect(card).toContain("{onToggleHidden && (");
  });

  it("adds no new colours", () => {
    for (const src of [picker, hiddenScreen]) {
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it("the helper wrapper reads the same list the store owns", () => {
    setHidden("goblet-squat", true);
    expect(isHidden("goblet-squat")).toBe(true);
    expect(hiddenCount()).toBe(1);
    setHidden("goblet-squat", false);
    expect(hiddenCount()).toBe(0);
  });
});
