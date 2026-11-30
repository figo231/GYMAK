import { describe, it, expect, beforeEach, vi } from "vitest";

let S;
beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  S = (await import("../src/lib/store/gymakStore.js")).default;
  S.resetAllData();
});

// 223 sentences people actually type into a food log: Egyptian meals, fast food,
// drinks, desserts, mixed plates, numbers in Arabic-Indic digits, and the
// spelling variants (ة/ه، ى/ي، أ/ا) that come out of a phone keyboard.
// Every one of them must produce at least one food with sane numbers.
const PHRASES = [
  "فطار فول وطعمية",
  "فول مدمس وطعمية وعيش بلدي",
  "طبق فول بالزيت",
  "2 طعمية وفول",
  "فول بالطحينة",
  "بيض مقلي وجبنة بيضاء",
  "عجة بالبسطرمة",
  "أومليت جبنة",
  "بيض مسلوق ولبن",
  "ساندوتش جبنة قريش",
  "جبنة رومي وعيش فينو",
  "عيش سن وجبنة شيدر",
  "توست بالجبنة",
  "زبادي بالعسل",
  "لبن رايب",
  "طبق كشري كبير",
  "كشري وسط",
  "ملوخية بالفراخ",
  "ملوخية باللحمة",
  "بامية باللحمة",
  "بامية بالبصل",
  "محشي كرنب",
  "محشي ورق عنب",
  "محشي كوسة",
  "محشي باذنجان",
  "محشي فلفل",
  "محشي مشكل",
  "فتة باللحمة",
  "فتة فراخ",
  "مسقعة",
  "مقلوبة فراخ",
  "شكشوكة",
  "رقاق باللحمة",
  "ممبار",
  "حمام محشي",
  "كبدة إسكندراني",
  "سجق اسكندراني",
  "حواوشي",
  "كفتة مشوية",
  "كباب",
  "شيش طاووق",
  "مكرونة بالبشاميل",
  "مكرونة بالصوص",
  "مكرونة نجرسكو",
  "رز معمر",
  "رز بالشعرية",
  "رز أبيض",
  "رز باللبن",
  "شوربة عدس",
  "شوربة لسان عصفور",
  "شوربة خضار",
  "سلطة خضراء",
  "سلطة بلدي",
  "طحينة",
  "بابا غنوج",
  "بطاطس مقلية",
  "بطاطس محمرة",
  "بطاطس مسلوقة",
  "شيبسي",
  "سمك بلطي مشوي",
  "سمك مقلي",
  "جمبري مشوي",
  "تونة",
  "سردين",
  "رنجة",
  "كوارع",
  "فسيخ",
  "ساندوتش شاورما فراخ",
  "ساندوتش كبدة",
  "ساندوتش سجق",
  "برجر لحمة",
  "بيتزا مارجريتا",
  "كريب فراخ",
  "ناجتس",
  "دونات",
  "كرواسون",
  "فطير مشلتت",
  "فطيرة جبنة",
  "كنافة",
  "قطايف",
  "بسبوسة",
  "أم علي",
  "مهلبية",
  "زلابية",
  "بلح الشام",
  "لقمة القاضي",
  "حلاوة طحينية",
  "شوكولاتة",
  "بسكويت",
  "كيك",
  "آيس كريم",
  "كاسترد",
  "تفاحة",
  "موزة",
  "برتقالة",
  "مانجا",
  "عنب",
  "بطيخ",
  "فراولة",
  "5 تمرات",
  "تين",
  "رمان",
  "جوافة",
  "كيوي",
  "أناناس",
  "مشمش",
  "خوخ",
  "كمثرى",
  "ليمون",
  "شاي بلبن",
  "قهوة سادة",
  "نسكافيه",
  "عصير مانجا",
  "عصير برتقال",
  "بيبسي",
  "كوكاكولا",
  "مياه",
  "عرقسوس",
  "كركديه",
  "تمر هندي",
  "سوبيا",
  "خشاف",
  "حليب",
  "اكلت ٣ بيضات و٢ رغيف عيش بلدي وكوباية شاي بلبن",
  "فطاري: فول وطعمية وجبنة بيضاء وشاي",
  "غداي كان محشي ورق عنب وفتة باللحمة",
  "عشا خفيف: زبادي وموزة و٢ تمرة",
  "طبق كبير مكرونة بالبشاميل",
  "طبق صغير رز معمر",
  "نص طبق كشري",
  "تلات أرباع فرخة مشوية",
  "ربع كيلو لحمة",
  "نص كيلو فراخ",
  "٢ كوباية شاي و٣ بسكويت",
  "100 جرام جبنة قريش و2 شريحة توست",
  "علبة تونة وكوب رز",
  "كيس شيبسي صغير",
  "شريحة جبنة رومي",
  "2 معلقة عسل",
  "كوباية لبن وموزة",
  "sandwich chicken 150 g",
  "banana and 200 g rice",
  "2 eggs and toast",
  "grilled chicken 200 g with salad",
  "فطار فول وطعمية وجبنة بيضاء وعيش بلدي وشاي بلبن",
  "غدا رز أبيض وملوخية بالفراخ وسلطة خضراء",
  "عشا تونة وسلطة و٢ توست وموزة",
  "غدا كشري وبيبسي وسلطة",
  "فطار بيض مقلي وجبنة رومي وعيش فينو وقهوة",
  "غدا مكرونة بالبشاميل وسلطة بلدي وبيبسي",
  "عشا زبادي وعسل و٣ تمرات ولوز",
  "غدا سمك بلطي مشوي ورز وسلطة طحينة",
  "فطار فطير مشلتت وجبنة قريش وشاي",
  "غدا محشي ورق عنب وفتة باللحمة وبطاطس مقلية",
  "عشا ساندوتش شاورما فراخ وبيبسي",
  "غدا كبسة فراخ وسلطة خضراء ولبن رايب",
  "فطار فول بالزيت و٢ طعمية وعيش سن وشاي أخضر",
  "غدا بامية باللحمة ورز أبيض",
  "عشا بيض مسلوق وتوست وجبنة شيدر",
  "غدا كفتة مشوية ورز معمر وسلطة",
  "فطار شكشوكة وعيش بلدي وشاي",
  "غدا شيش طاووق ورز وسلطة",
  "عشا حمص بالطحينة وعيش بلدي",
  "غدا مسقعة وعيش بلدي وسلطة",
  "فطار بيض جبنة عيش شاي",
  "غدا رز ملوخية فراخ سلطة",
  "عشا تونة توست موزة",
  "فطاري: 2 بيضة، جبنة بيضاء، عيش بلدي، كوباية شاي بلبن",
  "غداي: رز 200 جم، ملوخية 150 جم، فراخ 150 جم، سلطة",
  "عشا: تونة 100 جم، توست 2 شريحة، موزة",
  "اكلت: كشري 350 جم + بيبسي 330 مل",
  "٢ بيضة و٣ شرايح جبنة و٢ رغيف عيش بلدي",
  "١٠٠ جرام فراخ مشوية و٢٠٠ جرام رز",
  "٣ كوباية شاي بلبن و٤ بسكويت",
  "١.٥ كوب رز",
  "٢.٥ رغيف عيش",
  "عيشه بلدي وجبنه بيضه",
  "بيضه مسلوقه",
  "طماطم وخيار",
  "سلطه خضرا",
  "مكرونه بالبشاميل",
  "كبده اسكندراني",
  "سجق اسكندرانى",
  "شاورما فراخ",
  "دجاج مشوي",
  "لحمه مشويه",
  "2 eggs, cheese and bread",
  "chicken breast 200 g and rice",
  "tuna salad",
  "oatmeal with banana",
  "protein shake",
  "coffee with milk",
  "200 g grilled chicken, 150 g rice, salad",
  "طبق كبير كشري",
  "طبق صغير سلطة",
  "نص طبق مكرونة",
  "ربع فرخة و٢ رغيف",
  "تلات أرباع طبق رز",
  "نص كوباية لبن",
  "كوباية صغيرة شاي بلبن",
  "شريحة جبنة رومي و٢ شريحة توست",
  "علبة زبادي",
  "كيس شيبسي",
  "٢ علبة تونة",
  "٣ شرايح بسطرمة",
  "قطعة كنافة",
  "طبق بسبوسة",
  "كوباية سوبيا",
  "كوب كركديه",
  "عصير قصب",
  "٢ قطعة شوكولاتة",
  "كوباية نسكافيه",
  "كوباية قهوة سادة",
  "كوباية شاي أخضر",
  "بليلة",
  "فطار رمضان: تمر هندي وشوربة عدس وسمبوسة",
  "سحور: فول وطعمية وجبنة",
  "٢ موزة وتفاحة",
  "٣ تمرات وكوباية لبن",
  "نص بطيخ",
  "ربع كيلو عنب",
  "٢ برتقالة",
  "٢٠٠ جم فراولة",
];

const amount = (items, name) => {
  const hit = items.find((i) => i.name === name);
  return hit ? hit.grams : null;
};

describe("food coverage sweep (223 typed meals)", () => {
  it("parses every phrase into at least one food", () => {
    const misses = PHRASES.filter((p) => S.parseFood(p).length === 0);
    expect(misses).toEqual([]);
  });

  it("gives every parsed item a name and positive grams and calories", () => {
    const zeroCal = new Set(["مياه", "ماء"]); // water is a real log entry with 0 kcal
    const bad = [];
    for (const p of PHRASES) {
      for (const it of S.parseFood(p)) {
        const kcalOk = it.kcal > 0 || zeroCal.has(it.name);
        if (!it.name || !(it.grams > 0) || !kcalOk) bad.push([p, it.name, it.grams, it.kcal]);
      }
    }
    expect(bad).toEqual([]);
  });

  it("keeps a mixed meal's total in a believable range", () => {
    // A single sentence is a meal, not a week: anything over 4000 kcal means the
    // parser counted a whole dish twice or read a quantity as grams.
    const bad = PHRASES.map((p) => [p, S.parseFood(p).reduce((n, i) => n + i.kcal, 0)])
      .filter(([, kcal]) => kcal > 4000);
    expect(bad).toEqual([]);
  });

  it("never lists the same food twice in one sentence", () => {
    const dupes = [];
    for (const p of PHRASES) {
      const names = S.parseFood(p).map((i) => i.name);
      if (new Set(names).size !== names.length) dupes.push([p, names]);
    }
    expect(dupes).toEqual([]);
  });
});

describe("portions and fractions", () => {
  const cases = [
    ["طبق كبير مكرونة بالبشاميل", 450],
    ["طبق صغير رز معمر", 225],
    ["نص طبق كشري", 150],
    ["تلات أرباع فرخة مشوية", 750],
    ["تلات ارباع فرخة مشويه", 750],
    ["نص فرخة", 500],
    ["ربع كيلو لحمة", 250],
    ["نص كيلو لحمة", 500],
    ["علبة تونة", 150],
    ["علبة تونة كبيرة", 225],
    ["كيس شيبسي صغير", 23],
    ["شريحة جبنة رومي", 30],
    ["2 معلقة عسل", 20],
    ["٢ معلقة كبيرة عسل", 45],
    ["كوباية لبن", 200],
    ["ساندوتش شاورما فراخ", 200],
  ];
  for (const [text, grams] of cases) {
    it(`reads ${text} as ${grams} جم`, () => {
      expect(S.parseFood(text).map((i) => i.grams)).toEqual([grams]);
    });
  }
});

describe("one dish, one line", () => {
  // The dish name already contains the ingredient; counting the ingredient again
  // doubles the calories. These are the classic Egyptian ones.
  const single = ["فتة باللحمة", "فتة فراخ", "فطيرة جبنة", "زبادي بالعسل", "كوباية شاي بلبن", "بيض بالبسطرمة", "بامية باللحمة", "ملوخية بالفراخ", "رز باللبن"];
  for (const text of single) {
    it(`keeps ${text} as one food`, () => {
      expect(S.parseFood(text)).toHaveLength(1);
    });
  }
});

describe("typing styles", () => {
  it("accepts ة/ه and ى/ي and أ/ا spellings", () => {
    expect(S.parseFood("سلطه خضرا").length).toBe(1);
    expect(S.parseFood("مكرونه بالبشاميل").length).toBe(1);
    expect(S.parseFood("كبده اسكندراني").length).toBe(1);
    expect(S.parseFood("دجاج مشوي").length).toBe(1);
    expect(S.parseFood("بليلة").length).toBe(1);
    expect(S.parseFood("تلات ارباع طبق كشري")[0].grams).toBe(225);
  });

  it("reads Arabic-Indic digits", () => {
    expect(amount(S.parseFood("٣ بيضات"), "بيض")).toBe(150);
    expect(amount(S.parseFood("٢ رغيف عيش بلدي"), "عيش بلدي")).toBe(180);
  });

  it("keeps a quantity from leaking onto the next food across و", () => {
    const items = S.parseFood("200 جم مكرونة وصدر فراخ");
    expect(amount(items, "مكرونة")).toBe(200);
    expect(items.find((i) => i.name.includes("فراخ")).grams).toBe(100);
  });

  it("does not count the bread head and the named bread twice", () => {
    const items = S.parseFood("٢ رغيف عيش بلدي");
    expect(items).toHaveLength(1);
    expect(items[0].grams).toBe(180);
  });
});
