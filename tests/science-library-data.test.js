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
