import { describe, it, expect, beforeEach } from "vitest";
import { canTakeFirstRun, firstRunHolder, markFirstRunDone, releaseFirstRun, resetFirstRunQueue, takeFirstRun, subscribeFirstRun } from "../src/lib/firstRun";

describe("first-run queue", () => {
  beforeEach(() => resetFirstRunQueue());

  it("the device-data transfer holds the screen first", () => {
    expect(takeFirstRun("import")).toBe(true);
    expect(firstRunHolder()).toBe("import");
    expect(canTakeFirstRun("notify")).toBe(false);
    expect(takeFirstRun("notify")).toBe(false);
    expect(takeFirstRun("starter")).toBe(false);
  });

  it("notifications come next, then the starter program", () => {
    takeFirstRun("import");
    markFirstRunDone("import");
    expect(takeFirstRun("starter")).toBe(false);
    expect(takeFirstRun("notify")).toBe(true);
    markFirstRunDone("notify");
    expect(takeFirstRun("starter")).toBe(true);
  });

  it("a step that has nothing to ask does not hold the ones behind it", () => {
    markFirstRunDone("import");
    markFirstRunDone("notify");
    expect(takeFirstRun("starter")).toBe(true);
  });

  it("releasing someone else's turn does nothing", () => {
    takeFirstRun("import");
    releaseFirstRun("notify");
    expect(firstRunHolder()).toBe("import");
  });

  it("notifies subscribers so a waiting step can retry", () => {
    const seen = [];
    const off = subscribeFirstRun((h) => seen.push(h));
    takeFirstRun("import");
    releaseFirstRun("import");
    markFirstRunDone("import");
    takeFirstRun("notify");
    off();
    expect(seen).toEqual(["import", null, null, "notify"]);
  });
});
