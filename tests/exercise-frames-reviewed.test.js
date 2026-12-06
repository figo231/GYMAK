import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import Store from "../src/lib/store/gymakStore";
import { getExerciseFrames } from "../src/lib/exerciseImages";

// Four exercises used to have no demo because their art failed visual review.
// Correct art was generated and reviewed frame by frame on 2026-12-06, so they
// are back in the library and this test now locks that in.
const NOW_COVERED = ["barbell-front-squat", "db-pullover", "glute-bridge", "single-arm-cable-chest-press"];

describe("exercise demo frames", () => {
  it("every exercise has two frames", () => {
    Store.setOwnerView(true);
    const missing = Store.getExercises().filter((e) => !getExerciseFrames(e.id)).map((e) => e.id).sort();
    Store.setOwnerView(false);
    expect(missing).toEqual([]);
  });
  it("the four repaired exercises resolve to their own bundled frames", () => {
    for (const id of NOW_COVERED) {
      const frames = getExerciseFrames(id);
      expect(frames, id).toHaveLength(2);
      expect(frames[0].startsWith(`/exercises/${id}/0.webp`)).toBe(true);
      expect(frames[1].startsWith(`/exercises/${id}/1.webp`)).toBe(true);
      expect(readFileSync(`public/exercises/${id}/0.webp`).length).toBeGreaterThan(1000);
      expect(readFileSync(`public/exercises/${id}/1.webp`).length).toBeGreaterThan(1000);
    }
  });
});
