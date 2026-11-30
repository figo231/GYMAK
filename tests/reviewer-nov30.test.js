import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { shouldShowMigrationRow } from "../src/lib/profileLogic";

let S, A;
beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default;
  S.resetAllData();
  A = await import("../src/pages/AiCoach/answerEngine.js");
});

describe("food: one bread, not two", () => {
  it("does not count رغيف and عيش بلدي as two breads", () => {
    const items = S.parseFood("طبق كشري كبير و2 رغيف عيش بلدي");
    const breads = items.filter((i) => /عيش|رغيف|خبز/.test(i.name));
    expect(breads).toHaveLength(1);
    expect(breads[0].name).toBe("عيش بلدي");
    expect(breads[0].grams).toBe(180);
    const total = items.reduce((a, i) => a + i.kcal, 0);
    expect(total).toBeLessThan(1200); // was 1556 with the duplicate loaf
    expect(total).toBe(1079);
  });
  it("keeps the plain loaf and the fino loaf working", () => {
    expect(S.parseFood("2 رغيف عيش").map((i) => [i.name, i.grams])).toEqual([["رغيف عيش", 180]]);
    expect(S.parseFood("عيش فينو")[0].grams).toBe(70);
    expect(S.parseFood("عيش بلدي")[0].grams).toBe(90);
  });
});

describe("coach reads the constraints in the question", () => {
  it("parses weight, height, goal, place and equipment", () => {
    const ctx = A.readTrainingContext("85kg, 175cm, cut at home with no equipment");
    expect(ctx).toMatchObject({ weightKg: 85, heightCm: 175, goal: "cut", venue: "home", noEquipment: true });
    expect(A.readTrainingContext("٨٥ كجم و١٧٥ سم عايز تنشيف في البيت").weightKg).toBe(85);
  });
  it("answers a home cut with a bodyweight plan, not a gym split", () => {
    const out = A.answerFor("85kg, 175cm, cut at home with no equipment");
    expect(out).toContain("في البيت");
    expect(out).toContain("سكوات وزن الجسم");
    expect(out).toContain("170"); // 2 g/kg protein for a cut
    expect(out).not.toContain("Push Pull Legs");
    expect(out).toContain("مش برنامج مخصص من مدرب حقيقي");
  });
  it("still answers a plain plan request the old way", () => {
    const out = A.answerFor("اقترح برنامج");
    expect(out).toContain("برنامج");
    expect(out).not.toContain("سكوات وزن الجسم");
  });
  it("recommends the cut program for a cutting man instead of a gym bulk split", () => {
    S.setGender("male");
    S.setGoalMode("cut");
    expect(S.getRecommendedProgramId()).toBe("fat-loss");
    S.setGoalMode("bulk");
    expect(S.getRecommendedProgramId()).toBe("push-pull-legs");
  });
});

describe("account: transfer row only when there is something to transfer", () => {
  it("hides for a brand-new empty device", () => {
    expect(shouldShowMigrationRow({ lastMigration: null, isMigrating: false, hasLocalData: false })).toBe(false);
  });
  it("shows with device data, a failed transfer, or while transferring", () => {
    expect(shouldShowMigrationRow({ lastMigration: null, isMigrating: false, hasLocalData: true })).toBe(true);
    expect(shouldShowMigrationRow({ lastMigration: { status: "failed" }, isMigrating: false, hasLocalData: false })).toBe(true);
    expect(shouldShowMigrationRow({ lastMigration: null, isMigrating: true, hasLocalData: false })).toBe(true);
  });
  it("the account screen uses the helper", () => {
    expect(readFileSync("src/pages/Auth/Account.jsx", "utf8")).toContain("shouldShowMigrationRow({");
  });
});

describe("chat consent: three lines before the first message", () => {
  const src = readFileSync("src/pages/PrivateChat/PrivateChat.jsx", "utf8");
  it("shows exactly three short points and a link to the full terms", () => {
    const block = src.slice(src.indexOf('<ul className="pc-consent-points">'), src.indexOf("</ul>", src.indexOf('<ul className="pc-consent-points">')));
    const points = [...block.matchAll(/<li>\{tx\("([^"]+)"\)\}<\/li>/g)].map((m) => m[1]);
    expect(points).toHaveLength(3);
    for (const p of points) expect(p.length).toBeLessThan(160);
    expect(src).toContain('href={TERMS_URL}');
    expect(src).toContain("اقرأ الشروط والتفاصيل الكاملة");
  });
  it("keeps the full text behind a collapsed details block", () => {
    expect(src).toContain('<details className="pc-privacy"><summary>{tx("التفاصيل الكاملة قبل ما توافق")}</summary>');
    expect(src).toContain("CONSENT_DETAILS.map");
    const details = src.slice(src.indexOf("const CONSENT_DETAILS"), src.indexOf("];", src.indexOf("const CONSENT_DETAILS")));
    expect((details.match(/CHAT_PRIVACY|CHAT_HEALTH_NOTE/g) || []).length).toBe(2);
  });
});
