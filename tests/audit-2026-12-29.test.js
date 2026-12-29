// Regressions from the 29 Dec 2026 live audit of web-290059. Each block covers
// one of the five defects that round fixed, so none of them can come back.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

const EN_STATE = JSON.stringify({ settings: { lang: "en" } });
const AR_STATE = JSON.stringify({ settings: { lang: "ar" } });

async function english() {
  localStorage.setItem("gymak_state_v1", EN_STATE);
  const { loadDict } = await import("../src/lib/i18n/tx");
  await loadDict("en");
}

async function arabic() {
  localStorage.setItem("gymak_state_v1", AR_STATE);
}

describe("coach card line: the day unit is translated with its sentence", () => {
  beforeEach(() => localStorage.clear());

  it("reads '3 days since your last workout' on an English account", async () => {
    await english();
    const { coachLine } = await import("../src/lib/profileLogic");
    const { localISO, shiftISO } = await import("../src/lib/dateKey");
    const today = localISO();
    const line = coachLine([shiftISO(today, -3)], today);
    expect(line).toContain("3 days since your last workout");
    expect(line).not.toMatch(/[\u0600-\u06FF]/);
  });

  it("still reads '3 أيام' in Arabic", async () => {
    await arabic();
    const { coachLine } = await import("../src/lib/profileLogic");
    const { localISO, shiftISO } = await import("../src/lib/dateKey");
    const today = localISO();
    const line = coachLine([shiftISO(today, -3)], today);
    expect(line).toContain("3 أيام");
    expect(line).toContain("من آخر تمرين");
  });
});

describe("AI coach answers the progress question it is handed", () => {
  beforeEach(() => localStorage.clear());

  it("the English quick action reaches the same branch as the Arabic one", async () => {
    await english();
    const { answerFor } = await import("../src/pages/AiCoach/answerEngine");
    expect(answerFor("Analyze my progress")).toBe(answerFor("حلل تقدمي"));
  });

  it("does not fall through to the generic help text", async () => {
    await english();
    const { answerFor } = await import("../src/pages/AiCoach/answerEngine");
    const progress = answerFor("Analyze my progress");
    const unrelated = answerFor("zzz qqq");
    expect(progress).not.toBe(unrelated);
    expect(progress).not.toContain("You can ask me about");
  });
});

describe("workout button arrow belongs to the Arabic label only", () => {
  const src = readFileSync("src/pages/Exercises/Exercises.jsx", "utf8");

  it("keeps the arrow inside the Arabic branch", () => {
    expect(src).toContain('{isEn()?"Start / resume workout":"ابدأ أو كمّل تمرينك ←"}');
  });

  it("never appends the arrow after the English label", () => {
    expect(src).not.toContain('"ابدأ أو كمّل تمرينك"} ←');
    expect(src).not.toMatch(/Start \/ resume workout"[^}]{0,40}←/);
  });
});

describe("set counts read as one set or five sets", () => {
  beforeEach(() => localStorage.clear());

  it("agrees with the number in English", async () => {
    await english();
    const { setsWord } = await import("../src/lib/setsWord");
    expect(setsWord(1)).toBe("set");
    expect(setsWord(0)).toBe("sets");
    expect(setsWord(5)).toBe("sets");
    expect(setsWord(11)).toBe("sets");
  });

  it("follows the Arabic count rules", async () => {
    await arabic();
    const { setsWord } = await import("../src/lib/setsWord");
    expect(setsWord(1)).toBe("مجموعة");
    expect(setsWord(5)).toBe("مجموعات");
    expect(setsWord(11)).toBe("مجموعة");
  });

  it("both places that print a set count use it", () => {
    expect(readFileSync("src/pages/Stats/Stats.jsx", "utf8")).toContain("setsWord(summary.sets)");
    expect(readFileSync("src/pages/Stats/MuscleHeatmap.jsx", "utf8")).toContain("setsWord(sets[top])");
  });
});

describe("/goal and /target open the weight-goal card", () => {
  const router = readFileSync("src/router.jsx", "utf8");
  const profile = readFileSync("src/pages/Profile/Profile.jsx", "utf8");

  it("sends both old addresses to the profile with the goal in focus", () => {
    expect(router).toContain('{ path: "/goal", element: <Navigate to="/profile?focus=goal" replace /> }');
    expect(router).toContain('{ path: "/target", element: <Navigate to="/profile?focus=goal" replace /> }');
  });

  it("the profile scrolls to and highlights the goal row", () => {
    expect(profile).toContain('searchParams.get("focus")');
    expect(profile).toContain('focusTarget !== "goal"');
    expect(profile).toContain("ref={goalRowRef}");
    expect(profile).toContain("scrollIntoView");
    expect(profile).toContain("goalFlash");
  });
});
