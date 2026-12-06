import { describe, it, expect } from "vitest";
import Store from "../src/lib/store/gymakStore";
import { getExerciseFrames } from "../src/lib/exerciseImages";

// These four have art that failed visual review (wrong pose or wrong variation), so the app hides it and
// shows its SVG fallback instead of a misleading demo. Adding correct art removes an id from this list.
const REVIEWED_NO_DEMO = ["barbell-front-squat", "db-pullover", "glute-bridge", "single-arm-cable-chest-press"];

describe("exercise demo frames", () => {
  it("every exercise has two frames, except the reviewed-hidden ones", () => {
    Store.setOwnerView(true);
    const missing = Store.getExercises().filter((e) => !getExerciseFrames(e.id)).map((e) => e.id).sort();
    Store.setOwnerView(false);
    expect(missing).toEqual(REVIEWED_NO_DEMO);
  });
});
