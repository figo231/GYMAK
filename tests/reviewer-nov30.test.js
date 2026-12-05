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

describe("the coach screen is called مقترحات everywhere it shows", () => {
  const read = (p) => readFileSync(p, "utf8");
  it("header, empty state and input placeholder", () => {
    const src = read("src/pages/AiCoach/AiCoach.jsx");
    expect(src).toContain('{tx("مقترحات")}');
    expect(src).not.toContain("المدرّب الذكي");
    expect(src).not.toContain("مدرّبك الذكي");
    expect(src).not.toContain("مدربك الذكي");
  });
  it("profile entry card and history empty state", () => {
    expect(read("src/pages/Profile/Profile.jsx")).toContain('{tx("مقترحات")}');
    const hist = read("src/pages/History/History.jsx");
    expect(hist).toContain("اكتب في المقترحات");
    expect(hist).toContain("افتح المقترحات");
    expect(hist).not.toContain("المدرب الذكي");
  });
  it("onboarding slide and stored defaults", () => {
    expect(read("src/components/onboardingSlides.js")).toContain('title:"المقترحات"');
    expect(read("src/components/onboardingSlidesEn.js")).toContain('title:"Suggestions"');
    const store = read("src/lib/store/gymakStore.js");
    expect(store).toContain('ai_title: { ar: "مقترحات", en: "Suggestions" }');
  });
  it("english string is Suggestions", async () => {
    const { EN } = await import("../src/lib/i18n/en.js");
    expect(EN["مقترحات"]).toBe("Suggestions");
  });
});

describe("food parser: the whole list, not just bread", () => {
  it("every food alias parses to itself once and a leading 2 counts as two", () => {
    const foods = S.getSwapFoods();
    expect(foods.length).toBeGreaterThan(150);
    const bad = [];
    for (const f of foods) {
      for (const alias of f.aliases) {
        const one = S.parseFood(alias);
        if (one.length !== 1) { bad.push(`${alias} -> ${JSON.stringify(one.map((i) => i.name))}`); continue; }
        const two = S.parseFood("2 " + alias);
        if (two.length !== 1) bad.push(`2 ${alias} -> ${JSON.stringify(two.map((i) => [i.name, i.grams]))}`);
        else if (two[0].grams < one[0].grams) bad.push(`qty ${alias}: ${one[0].grams} -> ${two[0].grams}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("a two-word dish is one item, never the dish plus its own word", () => {
    const bad = [];
    for (const f of S.getSwapFoods()) for (const alias of f.aliases) {
      if (!alias.includes(" ")) continue;
      const items = S.parseFood("2 " + alias);
      if (items.length !== 1) bad.push(`${alias} -> ${JSON.stringify(items.map((i) => [i.name, i.grams]))}`);
    }
    expect(bad).toEqual([]);
  });
  it("و starts a new item: the previous quantity does not leak forward", () => {
    const g = (t) => Object.fromEntries(S.parseFood(t).map((i) => [i.name, i.grams]));
    expect(g("طبق مكرونة 250 جم وصدر فراخ 150 جم").مكرونة).toBe(250);
    expect(g("طبق مكرونة 250 جم وصدر فراخ 150 جم")["صدر فراخ"]).toBe(150);
    expect(g("200 جم رز و3 بيض")).toEqual({ رز: 200, بيض: 150 });
    expect(g("2 بيضة ورغيف عيش بلدي")).toEqual({ بيضة: 100, "عيش بلدي": 90 });
    expect(g("100 جم حمص و2 خيار")).toEqual({ "حمص": 100, خيار: 200 });
  });
  it("mixed meals of three to five items keep every item once with its own amount", () => {
    const meals = [
      { t: "فطار 2 بيضة ورغيف عيش بلدي وكوب لبن", want: { بيضة: 100, "عيش بلدي": 90, لبن: 200 } },
      { t: "200 جم فراخ مشوية و150 جم رز وكوب سلطة", want: { "فراخ مشوية": 200, رز: 150, سلطة: 200 } },
      { t: "طبق مكرونة 250 جم وصدر فراخ 150 جم وكوب لبن وموزة", want: { مكرونة: 250, "صدر فراخ": 150, لبن: 200, موزة: 120 } },
      { t: "١٠٠ جرام حمص بالطحينة و٢ خيار", want: { "حمص بالطحينة": 100, خيار: 200 } },
      { t: "2 ساندوتش جبنة وكوب عصير برتقال", want: { "ساندوتش جبنة": 200, "عصير برتقال": 200 } },
      { t: "طبق كشري كبير و2 رغيف عيش بلدي", want: { "طبق كشري كبير": 350, "عيش بلدي": 180 } },
    ];
    for (const m of meals) {
      const items = S.parseFood(m.t);
      expect(items, m.t).toHaveLength(Object.keys(m.want).length);
      expect(Object.fromEntries(items.map((i) => [i.name, i.grams])), m.t).toEqual(m.want);
    }
  });
  it("units and Arabic-Indic digits work across foods", () => {
    const g = (t) => S.parseFood(t).map((i) => [i.name, i.grams]);
    expect(g("٢ كوباية شاي")).toEqual([["شاي", 400]]); // "كوباية" is read as a unit (200 جم), not part of the name
    expect(g("٣ بسكويت")).toEqual([["بسكويت", 300]]);
    expect(g("نص كيلو فراخ مشوية")).toEqual([["فراخ مشوية", 500]]);
    expect(g("250 جرام رز")).toEqual([["رز", 250]]);
  });
});

describe("coach reading is general, not tuned to one question", () => {
  it("works for a woman cutting at home", () => {
    S.setGender("female");
    S.setGoalMode("cut");
    expect(S.getRecommendedProgramId()).toBe("w-tone-body");
    const out = A.answerFor("وزني ٧٥ كجم وطولي ١٦٥ سم وعايزة أخس في البيت من غير أدوات");
    expect(out).toContain("75 كجم");
    expect(out).toContain("سكوات وزن الجسم");
    expect(out).toContain("150"); // 2 g/kg
  });
  it("bulk at home gets a surplus, not a deficit", () => {
    S.setGender("male");
    const out = A.answerFor("عايز أضخم في البيت من غير أدوات، وزني 70 كجم وطولي 170 سم");
    expect(out).toContain("هدفك تضخيم");
    expect(out).toContain("126"); // 1.8 g/kg
    expect(out).toContain("250 إلى 400");
    expect(out).not.toContain("عجز السعرات");
  });
  it("gym questions get the gym answer in both languages", () => {
    S.setGender("male");
    expect(A.answerFor("عايز برنامج تنشيف في الجيم")).toContain("تنشيف وحرق دهون");
    expect(A.answerFor("I'm 90kg, 180cm and I want to bulk at the gym")).toContain("Push Pull Legs");
  });
  it("does not hijack a how-to or a plain weight question", () => {
    expect(A.answerFor("ازاي أعمل سكوات بار")).not.toContain("خطة 3 أيام");
    expect(A.answerFor("وزني زاد إيه آخر أسبوع؟")).not.toContain("خطة 3 أيام");
  });
});
