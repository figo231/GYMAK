import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

// No network: the coach check reads coach_assignments through this client.
vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false }, registerPlugin: () => ({}) }));

import Store from "../src/lib/store/gymakStore";
import { STARTER_ACTIVITIES, starterAssessment, starterProgramId } from "../src/lib/starterProgram";
import { loadStarterSetup, saveStarterSetup, starterSetupNeeded, starterSetupStatus, validStarterSetup } from "../src/lib/starterProgramDraft";

const owner = "00000000-0000-4000-8000-000000000001";
const setup = readFileSync("src/pages/Programs/StarterSetup.jsx", "utf8");
const ask = readFileSync("src/components/StarterSetupAsk.jsx", "utf8");
const app = readFileSync("src/App.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");
const profile = readFileSync("src/pages/Profile/Profile.jsx", "utf8");

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("gymak_local_data_owner_v1", owner);
  Store.invalidateCache();
  Store.resetAllData();
});

describe("mapping the two answers to a program", () => {
  it("maps every activity level to a program that exists in the app", () => {
    const male = STARTER_ACTIVITIES.map(([k]) => starterProgramId(k, "male"));
    const female = STARTER_ACTIVITIES.map(([k]) => starterProgramId(k, "female"));
    expect(male).toEqual(["full-body", "full-body", "upper-lower", "push-pull-legs"]);
    expect(female).toEqual(["w-beginner-start", "w-beginner-start", "w-tone-body", "w-upper-lower-4"]);
    for (const id of [...male, ...female]) expect(Store.getAllPrograms().some((p) => p.id === id), id).toBe(true);
  });

  it("every mapped program has a real template with exercises", () => {
    for (const gender of ["male", "female"]) {
      for (const [k] of STARTER_ACTIVITIES) {
        const id = starterProgramId(k, gender);
        const days = Store.programTemplate(id);
        expect(days.length, id).toBeGreaterThan(0);
        days.forEach((d) => expect(d.exerciseIds.length, id).toBeGreaterThan(0));
      }
    }
  });

  it("rejects impossible answers", () => {
    expect(starterAssessment({ weight: "", activity: "low", ack: true }).error).toBe("invalid");
    expect(starterAssessment({ weight: 24, activity: "low", ack: true }).error).toBe("invalid");
    expect(starterAssessment({ weight: 251, activity: "low", ack: true }).error).toBe("invalid");
    expect(starterAssessment({ weight: 80, activity: "sometimes", ack: true }).error).toBe("invalid");
    expect(starterAssessment({ weight: 80, activity: "low", ack: false }).error).toBe("ack");
    const ok = starterAssessment({ weight: 80, activity: "moderate", ack: true }, "male");
    expect(ok).toMatchObject({ programId: "upper-lower", weight: 80, activity: "moderate" });
  });

  it("mirrors the diet wizard: a flagged medical answer generates no program", () => {
    const flagged = starterAssessment({ weight: 80, activity: "high", medical: true, ack: true }, "male");
    expect(flagged).toEqual({ error: "specialist" });
    expect(flagged.programId).toBeUndefined();
  });

  it("flags a weight outside the usual band without blocking", () => {
    expect(starterAssessment({ weight: 40, activity: "low", ack: true }).outOfRange).toBe(true);
    expect(starterAssessment({ weight: 160, activity: "low", ack: true }).outOfRange).toBe(true);
    expect(starterAssessment({ weight: 80, activity: "low", ack: true }).outOfRange).toBe(false);
  });
});

describe("answers on the device", () => {
  it("saves, reloads and resumes a partial answer", () => {
    expect(starterSetupNeeded(owner)).toBe(true);
    saveStarterSetup(owner, { answers: { weight: "82" }, step: 1, status: "draft" });
    expect(starterSetupNeeded(owner)).toBe(false);
    const back = loadStarterSetup(owner);
    expect(back.answers).toEqual({ weight: "82", activity: "", medical: false, ack: false });
    expect(back.step).toBe(1);
    expect(back.status).toBe("draft");
  });

  it("keeps the answers on this device only (no state in the app store, no sync field)", () => {
    saveStarterSetup(owner, { answers: { weight: "82", activity: "moderate" }, step: 2, status: "draft" });
    const raw = localStorage.getItem("gymak_state_v1") || "";
    expect(raw).not.toContain("82");
    const sync = JSON.stringify(Store.getRawStateForSync());
    expect(sync).not.toContain("82");
    // Nothing named for the setup exists in the synced state shape either.
    expect(Object.keys(Store.getRawStateForSync()).some((k) => /starter/i.test(k))).toBe(false);
  });

  it("is per account", () => {
    saveStarterSetup(owner, { answers: { weight: "82" }, step: 0, status: "asked" });
    expect(starterSetupStatus("11111111-1111-4111-8111-111111111111")).toBe("none");
    expect(starterSetupStatus(owner)).toBe("asked");
  });

  it("refuses a malformed draft instead of storing it", () => {
    expect(validStarterSetup({ schema: 1, status: "draft", answers: { weight: "heavy", activity: "", medical: false, ack: false }, step: 0, programId: null })).toBe(false);
    expect(() => saveStarterSetup(owner, { answers: { weight: "heavy" }, step: 0, status: "draft" })).toThrow();
    expect(loadStarterSetup(owner)).toBe(null);
  });
});

describe("applying it", () => {
  it("applies the mapped program through Store.applyProgram", () => {
    const a = starterAssessment({ weight: 78, activity: "light", ack: true }, "male");
    Store.applyProgram(a.programId);
    expect(Store.getActiveProgram().id).toBe("full-body");
    expect(Store.getProgramDays("full-body").length).toBeGreaterThan(0);
    // A starting point, not a locked program: the user can still change it.
    Store.applyProgram("upper-lower");
    expect(Store.getActiveProgram().id).toBe("upper-lower");
    Store.stopProgram();
    expect(Store.getActiveProgram()).toBe(null);
  });

  it("does not replace a coach's program by itself", () => {
    // The guard lives in the screen: it reads the latest coach assignment and
    // stops when that program is the one running.
    expect(setup).toContain("latestAssignment()");
    expect(setup).toContain("if (coachProgramId) return;");
    expect(setup).toContain("starter-coach-kept");
    expect(setup).not.toMatch(/applyProgram\([^)]*coach/);
  });
});

describe("first run", () => {
  it("asks once, after the tour, and is mounted in the app shell", () => {
    expect(app).toContain('import StarterSetupAsk from "./components/StarterSetupAsk";');
    expect(app).toContain("onboarded && <StarterSetupAsk />");
    expect(ask).toContain("starterSetupNeeded(id)");
    expect(ask).toContain('status: "asked"');
    expect(ask).toContain("Store.getActiveProgram()");
  });

  it("is reachable later and resumable from settings", () => {
    expect(router).toContain('path: "/programs/setup"');
    expect(profile).toContain('to="/programs/setup"');
    expect(setup).toContain("loadStarterSetup(owner)");
    expect(setup).toContain("saveStarterSetup(owner");
    expect(setup).toContain("غيّر إجاباتي");
    expect(setup).toContain("بعدين");
  });

  it("asks the diet wizard's medical question and routes to a specialist", () => {
    expect(setup).toContain("حمل أو رضاعة، حالة طبية أو أدوية بتأثر على التمرين");
    expect(setup).toContain('assessment.error === "specialist"');
    expect(setup).toContain('to="/professionals"');
    expect(setup).toContain("starter-specialist");
  });
});
