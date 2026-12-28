import { describe, it, expect, beforeEach } from "vitest";
import { canTakeFirstRun, firstRunHolder, markFirstRunDone, releaseFirstRun, resetFirstRunQueue, takeFirstRun, subscribeFirstRun } from "../src/lib/firstRun";

describe("first-run queue", () => {
  beforeEach(() => resetFirstRunQueue());

  it("the device-data transfer holds the screen first", () => {
    expect(takeFirstRun("import")).toBe(true);
    expect(firstRunHolder()).toBe("import");
    expect(canTakeFirstRun("setup")).toBe(false);
    expect(takeFirstRun("setup")).toBe(false);
    expect(takeFirstRun("tour")).toBe(false);
  });

  it("then the three questions, then the tour, then the notification ask", () => {
    takeFirstRun("import");
    markFirstRunDone("import");
    expect(takeFirstRun("tour")).toBe(false);
    expect(takeFirstRun("setup")).toBe(true);
    markFirstRunDone("setup");
    expect(takeFirstRun("tour")).toBe(true);
    expect(takeFirstRun("notify")).toBe(false);
    markFirstRunDone("tour");
    expect(takeFirstRun("notify")).toBe(true);
  });

  it("a step that has nothing to ask does not hold the ones behind it", () => {
    markFirstRunDone("import");
    markFirstRunDone("setup");
    expect(takeFirstRun("tour")).toBe(true);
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
    takeFirstRun("setup");
    off();
    expect(seen).toEqual(["import", null, null, "setup"]);
  });
});
