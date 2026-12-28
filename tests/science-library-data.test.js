import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync("public/landing/science-data.json", "utf8"));
const html = readFileSync("public/landing.html", "utf8");
const FIELDS = ["nutrition","weight","protein","hydration","supplements","body","injury","training","cardio","sleep","habits","ramadan"];

describe("science library data file", () => {
  it("has the expected entries and unique ids and urls", () => {
    // 44 at the 2026-12-23 release; the 2026-12-27 women's batch adds four sourced cards.
    expect(data.length).toBe(50);
    expect(new Set(data.map((r) => r.id)).size).toBe(data.length);
    expect(new Set(data.map((r) => r.url)).size).toBe(data.length);
  });
  it("every entry has the required fields and a valid category", () => {
    for (const r of data) {
      for (const k of ["id", "title", "authors", "org", "venue", "kind", "type", "field", "summary", "used", "url"]) {
        expect(typeof r[k], r.id + "." + k).toBe("string");
        expect(r[k].length, r.id + "." + k).toBeGreaterThan(2);
      }
      expect(["study", "official"]).toContain(r.kind);
      expect(FIELDS).toContain(r.field);
      expect(r.year === null || (Number.isInteger(r.year) && r.year >= 1980 && r.year <= 2030), r.id).toBe(true);
      expect(r.url.startsWith("https://"), r.id).toBe(true);
      expect(r.url).not.toMatch(/\s/);
    }
  });
  it("no em dashes or placeholder text in the copy", () => {
    const all = JSON.stringify(data);
    expect(all).not.toContain("\u2014");
    expect(all.toLowerCase()).not.toContain("lorem");
    expect(all).not.toContain("TODO");
  });
  it("a missing year is shown as unconfirmed, never guessed", () => {
    expect(data.filter((r) => r.year === null).map((r) => r.id).sort()).toEqual(["nhlbi-clinical-guidelines", "nhs-vlcd"]);
  });
});

describe("welcome page wiring", () => {
  it("keeps the existing sections and adds the library before the final download block", () => {
    for (const c of ['class="hero"', 'class="stats"', 'class="apk27"', 'class="big"', 'class="final"']) expect(html).toContain(c);
    expect(html.indexOf('id="science"')).toBeGreaterThan(html.indexOf('class="big"'));
    expect(html.indexOf('id="science"')).toBeLessThan(html.indexOf('class="final"'));
  });
  it("has the footer link and loads the assets", () => {
    expect(html).toContain('href="#science"');
    expect(html).toContain("المراجع العلمية | Scientific References");
    expect(html).toContain("/landing/science.css");
    expect(html).toContain("/landing/science.js");
  });
  it("says PubMed is a database and that no institution endorses GYMAK", () => {
    expect(html).toContain("PubMed قاعدة بيانات للأبحاث الطبية وليست جهة اعتماد للتطبيق");
    expect(html).toContain("اعتمدت GYMAK أو تتعاون معه");
  });
});

describe("training frequency card", () => {
  // The card used to rest on Schoenfeld 2016 (10 studies), which said training a
  // muscle twice a week beat once. The same team's 2019 review (25 studies)
  // found no meaningful difference once weekly volume is equated, so the card
  // was repointed at it on 2026-12-28.
  it("cites the 2019 review, not the superseded 2016 one", () => {
    const card = data.find((r) => r.id === "schoenfeld-2019-frequency");
    expect(card).toBeTruthy();
    expect(card.year).toBe(2019);
    expect(card.authors).toContain("Grgic");
    expect(card.url).toBe("https://pubmed.ncbi.nlm.nih.gov/30558493/");
    expect(card.note).toContain("30558493");
    expect(data.some((r) => r.url === "https://pubmed.ncbi.nlm.nih.gov/27102172/")).toBe(false);
  });

  it("carries the 2019 paper's own title, not the 2016 one", () => {
    // The 2019 card was first written with the 2016 title
    // ("Effects of Resistance Training Frequency on Measures of Muscle
    // Hypertrophy"), which belongs to Schoenfeld, Ogborn and Krieger 2016.
    const card = data.find((r) => r.id === "schoenfeld-2019-frequency");
    expect(card.title.startsWith("How many times per week should a muscle be trained")).toBe(true);
    expect(card.title).toContain("resistance training frequency");
    expect(card.title).not.toContain("Measures of Muscle Hypertrophy");
    expect(card.venue).toContain("37(11):1286-1295");
  });

  it("says frequency is a personal choice at equal volume", () => {
    const card = data.find((r) => r.id === "schoenfeld-2019-frequency");
    expect(card.summary).toContain("مفيش فرق معنوي");
    expect(card.summary).toContain("اختيار شخصي");
  });

  it("no card repeats the old claim that more frequent training grows more muscle", () => {
    const oldClaims = [
      "أعطى نموًا أفضل من مرة",
      "أفضل من مرة واحدة",
      "سبب تدريب كل عضلة مرتين أسبوعيًا في البرامج",
    ];
    for (const card of data) {
      const text = [card.summary, card.used, card.note].join(" ");
      for (const claim of oldClaims) expect(text, card.id).not.toContain(claim);
    }
  });
});
