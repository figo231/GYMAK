import { describe, it, expect } from "vitest";
import { WEEKLY_SET_TARGET, targetState } from "../src/pages/Stats/MuscleWeeklyTargets";

describe("weekly sets per muscle", () => {
  it("uses the number the app's programs are built on", () => {
    expect(WEEKLY_SET_TARGET).toBe(10);
  });
  it("classifies a week against the target", () => {
    expect(targetState(0)).toBe("none");
    expect(targetState(4)).toBe("under");
    expect(targetState(10)).toBe("on");
    expect(targetState(20)).toBe("on");
    expect(targetState(21)).toBe("over");
  });
});
