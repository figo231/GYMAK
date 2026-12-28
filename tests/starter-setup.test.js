import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

// No network: the coach check reads coach_assignments through this client.
vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));

import Store from "../src/lib/store/gymakStore";
import { FIRST_RUN_SLIDES, WELCOME_SLIDES } from "../src/components/onboardingSlides";
import { FIRST_RUN_SLIDES_EN } from "../src/components/onboardingSlidesEn";
import { STARTER_LEVELS, starterAssessment, starterGoals, pickStarterProgram } from "../src/lib/starterProgram";
import { loadStarterSetup, saveStarterSetup, starterSetupNeeded, starterSetupStatus, validStarterSetup } from "../src/lib/starterProgramDraft";

const owner = "00000000-0000-4000-8000-000000000001";
const page = readFileSync("src/pages/Programs/StarterSetup.jsx", "utf8");
const wizard = readFileSync("src/components/FirstRunSetup.jsx", "utf8");
const flow = readFileSync("src/components/FirstRunFlow.jsx", "utf8");
const app = readFileSync("src/App.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");
const profile = readFileSync("src/pages/Profile/Profile.jsx", "utf8");

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", owner);
  Store.invalidateCache();
  Store.resetAllData();
  Store.setGender("male");
});

describe("goal + level to a program", () => {
  it("offers the goal modes each account can actually pick", () => {
    expect(starterGoals("male")).toEqual(["bulk", "cut", "recomp"]);
    expect(starterGoals("female")).toEqual(["bulk", "cut", "tone", "glutes", "recomp"]);
  });

  it("always lands on a program this account can see, with real training days", () => {
    for (const gender of ["male", "female"]) {
      Store.setGender(gender);
      const programs = Store.getPrograms();
      for (const goal of starterGoals(gender)) {
        for (const [level] of STARTER_LEVELS) {
          const p = pickStarterProgram({ goal, level, gender, programs });
          expect(p, `${gender}/${goal}/${level}`).toBeTruthy();
          expect(programs.some((x) => x.id === p.id), p.id).toBe(true);
          expect(p.only === "female" ? gender === "female" : true, p.id).toBe(true);
          const days = Store.getProgramDays(p.id);
          expect(days.length, p.id).toBeGreaterThan(0);
          days.forEach((d) => expect(d.exercises.length, p.id).toBeGreaterThan(0));
        }
      }
    }
  });

  it("never sends a beginner to an advanced program", () => {
    for (const gender of ["male", "female"]) {
      Store.setGender(gender);
      const programs = Store.getPrograms();
      for (const goal of starterGoals(gender)) {
        const p = pickStarterProgram({ goal, level: "beginner", gender, programs });
        expect(p.level, `${gender}/${goal}`).not.toBe("متقدم");
      }
    }
  });

  it("gives the same answer twice (deterministic)", () => {
    const programs = Store.getPrograms();
    const a = pickStarterProgram({ goal: "bulk", level: "intermediate", gender: "male", programs });
    const b = pickStarterProgram({ goal: "bulk", level: "intermediate", gender: "male", programs });
    expect(a.id).toBe(b.id);
    expect(a.id).toBe("push-pull-legs");
  });

  it("still answers when a preferred program is not in the visible list", () => {
    const programs = Store.getPrograms().filter((p) => p.id !== "fat-loss");
    const p = pickStarterProgram({ goal: "cut", level: "beginner", gender: "male", programs });
    expect(p).toBeTruthy();
    expect(programs.some((x) => x.id === p.id)).toBe(true);
  });
});

describe("checking the answers", () => {
  const ok = { goal: "cut", weight: "78", level: "beginner" };

  it("rejects a missing or impossible answer", () => {
    expect(starterAssessment({ ...ok, goal: "" }, "male", Store.getPrograms()).error).toBe("invalid");
    expect(starterAssessment({ ...ok, goal: "glutes" }, "male", Store.getPrograms()).error).toBe("invalid");
    expect(starterAssessment({ ...ok, weight: "" }, "male", Store.getPrograms()).error).toBe("invalid");
    expect(starterAssessment({ ...ok, weight: 24 }, "male", Store.getPrograms()).error).toBe("invalid");
    expect(starterAssessment({ ...ok, weight: 251 }, "male", Store.getPrograms()).error).toBe("invalid");
    expect(starterAssessment({ ...ok, level: "pro" }, "male", Store.getPrograms()).error).toBe("invalid");
  });

  it("accepts a real answer and names the program", () => {
    const a = starterAssessment(ok, "male", Store.getPrograms());
    expect(a).toMatchObject({ programId: "fat-loss", goal: "cut", level: "beginner", weight: 78 });
    expect(a.outOfRange).toBe(false);
  });

  it("mirrors the diet wizard: a flagged medical answer generates no program", () => {
    const flagged = starterAssessment({ ...ok, medical: true }, "male", Store.getPrograms());
    expect(flagged).toEqual({ error: "specialist" });
    expect(flagged.programId).toBeUndefined();
  });

  it("flags a weight outside the usual band without blocking", () => {
    expect(starterAssessment({ ...ok, weight: 40 }, "male", Store.getPrograms()).outOfRange).toBe(true);
    expect(starterAssessment({ ...ok, weight: 160 }, "male", Store.getPrograms()).outOfRange).toBe(true);
  });
});

describe("answers on the device", () => {
  it("saves, reloads and resumes a partial answer", () => {
    expect(starterSetupNeeded(owner, localStorage, "male")).toBe(true);
    saveStarterSetup(owner, { answers: { goal: "cut", weight: "82" }, step: 1, status: "draft" }, localStorage, "male");
    expect(starterSetupNeeded(owner, localStorage, "male")).toBe(false);
    const back = loadStarterSetup(owner, localStorage, "male");
    expect(back.answers).toEqual({ goal: "cut", weight: "82", level: "", medical: false });
    expect(back.step).toBe(1);
    expect(back.status).toBe("draft");
  });

  it("keeps the answers on this device only (nothing in the synced state)", () => {
    saveStarterSetup(owner, { answers: { goal: "cut", weight: "82", level: "beginner" }, step: 2, status: "done", programId: "fat-loss" }, localStorage, "male");
    const raw = localStorage.getItem("gymak_state_v1") || "";
    expect(raw).not.toContain("82");
    expect(JSON.stringify(Store.getRawStateForSync())).not.toContain("82");
    expect(Object.keys(Store.getRawStateForSync()).some((k) => /starter/i.test(k))).toBe(false);
  });

  it("is per account", () => {
    saveStarterSetup(owner, { answers: { goal: "cut" }, step: 0, status: "asked" }, localStorage, "male");
    expect(starterSetupStatus("11111111-1111-4111-8111-111111111111", localStorage, "male")).toBe("none");
    expect(starterSetupStatus(owner, localStorage, "male")).toBe("asked");
  });

  it("refuses a malformed draft instead of storing it", () => {
    expect(validStarterSetup({ schema: 2, status: "draft", answers: { goal: "cut", weight: "heavy", level: "", medical: false }, step: 0, programId: null }, "male")).toBe(false);
    expect(() => saveStarterSetup(owner, { answers: { weight: "heavy" }, step: 0, status: "draft" }, localStorage, "male")).toThrow();
    expect(loadStarterSetup(owner, localStorage, "male")).toBe(null);
  });

  it("treats an old weight-and-activity record as already asked, and does not re-ask", () => {
    localStorage.setItem("gymak_starter_setup_v1:" + owner, JSON.stringify({ schema: 1, answers: { weight: "80", activity: "low", medical: false, ack: true }, step: 2, status: "done", programId: "full-body" }));
    const back = loadStarterSetup(owner, localStorage, "male");
    expect(back.legacy).toBe(true);
    expect(back.status).toBe("done");
    expect(starterSetupNeeded(owner, localStorage, "male")).toBe(false);
  });
});

describe("applying it", () => {
  it("applies the mapped program through Store.applyProgram", () => {
    const a = starterAssessment({ goal: "bulk", weight: 78, level: "beginner" }, "male", Store.getPrograms());
    Store.applyProgram(a.programId);
    expect(Store.getActiveProgram().id).toBe("full-body");
    expect(Store.getProgramDays("full-body").length).toBeGreaterThan(0);
    // A starting point, not a locked program: the user can still change it.
    Store.applyProgram("upper-lower");
    expect(Store.getActiveProgram().id).toBe("upper-lower");
    Store.stopProgram();
    expect(Store.getActiveProgram()).toBe(null);
  });

  it("sets the goal mode, so the calorie target follows the same answer", () => {
    Store.setGoalMode("cut");
    expect(Store.getGoalMode()).toBe("cut");
  });

  it("does not replace a coach's program by itself", () => {
    expect(page).toContain("latestAssignment()");
    expect(page).toContain("coachProgramId");
    expect(page).toContain("starter-coach-kept");
  });
});

describe("first run", () => {
  it("runs the three questions as the first open of a signed-in account", () => {
    expect(app).toContain('import FirstRunFlow from "./components/FirstRunFlow";');
    expect(app).toContain("onboarded && <FirstRunFlow />");
    expect(flow).toContain("starterSetupNeeded(id");
    expect(flow).toContain("tourDone(id)");
    expect(flow).toContain('takeFirstRun(step)');
    expect(wizard).toContain('data-testid="first-run-goal"');
    expect(wizard).toContain('data-testid="first-run-weight"');
    expect(wizard).toContain('data-testid="first-run-level"');
    expect(wizard).toContain('data-testid="first-run-ready"');
    expect(wizard).toContain("Store.applyProgram(a.programId)");
    expect(wizard).toContain('Store.setGoalMode(nextAnswers.goal)');
    // The weight answer is never turned into an uploaded weigh-in.
    expect(wizard).not.toContain("saveWeight");
  });

  it("keeps the four-screen tour short and per account", () => {
    expect(flow).toContain("FIRST_RUN_SLIDES");
    expect(FIRST_RUN_SLIDES.length).toBe(4);
    expect(WELCOME_SLIDES.length).toBe(1);
    expect(FIRST_RUN_SLIDES_EN.length).toBe(4);
    const tour = readFileSync("src/lib/firstRunTour.js", "utf8");
    expect(tour).toContain("gymak_first_tour_v1:");
  });

  it("is reachable later and editable from settings", () => {
    expect(router).toContain('path: "/programs/setup"');
    expect(profile).toContain('to="/programs/setup"');
    expect(page).toContain("FirstRunSetup");
  });

  it("asks the diet wizard's medical question and routes to a specialist", () => {
    expect(wizard).toContain("حمل أو رضاعة، حالة طبية أو أدوية، إصابة أو عملية جراحية، أو تاريخ اضطراب أكل");
    expect(wizard).toContain('status: "specialist"');
    expect(wizard).toContain('to="/professionals"');
    expect(wizard).toContain('data-testid="first-run-specialist"');
  });
});
