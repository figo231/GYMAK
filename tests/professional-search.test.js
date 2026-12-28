import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  filterProfessionals,
  matchProfessional,
  normalizeProfessionalText,
  shouldLoadMoreForSearch,
} from "../src/lib/professionalSearch";

const rows = [
  { user_id: "c1", name: "أحمد مدرب", bio: "تدريب مقاومة وبناء عضلات", kind: "coach" },
  { user_id: "d1", name: "د. منى", bio: "تغذية علاجية وتخسيس", kind: "doctor" },
  { user_id: null, name: "بلا حساب", bio: "صف لا يخص أحد" },
];

describe("finding a coach or doctor by name or by what the card says", () => {
  it("matches Arabic loosely: hamza, ta marbuta, tashkeel and tatweel do not matter", () => {
    expect(normalizeProfessionalText("أَحْمَد")).toBe("احمد");
    expect(normalizeProfessionalText("تغـذيــة")).toBe("تغذيه");
    expect(matchProfessional({ name: "تغذية علاجية" }, "تغذيه")).toBe(true);
    expect(matchProfessional({ name: "أحمد" }, "احمد")).toBe(true);
  });

  it("searches the bio as well as the name, so a need finds a person", () => {
    expect(filterProfessionals(rows, "تخسيس").map((r) => r.user_id)).toEqual(["d1"]);
    expect(filterProfessionals(rows, "عضلات").map((r) => r.user_id)).toEqual(["c1"]);
  });

  it("needs every word of the query, in any order", () => {
    expect(filterProfessionals(rows, "منى تغذية").map((r) => r.user_id)).toEqual(["d1"]);
    expect(filterProfessionals(rows, "منى عضلات")).toEqual([]);
  });

  it("an empty query keeps the whole page, and rows without an account are dropped", () => {
    expect(filterProfessionals(rows, "").map((r) => r.user_id)).toEqual(["c1", "d1"]);
    expect(filterProfessionals(rows, "   ")).toHaveLength(2);
    expect(filterProfessionals(null, "x")).toEqual([]);
  });

  it("only pulls another page while a search is empty-handed, and never more than three", () => {
    expect(shouldLoadMoreForSearch("تخسيس", [], true, 0)).toBe(true);
    expect(shouldLoadMoreForSearch("تخسيس", [], false, 0)).toBe(false);
    expect(shouldLoadMoreForSearch("تخسيس", [], true, 3)).toBe(false);
    expect(shouldLoadMoreForSearch("تخسيس", [rows[0]], true, 0)).toBe(false);
    expect(shouldLoadMoreForSearch("", [], true, 0)).toBe(false);
  });
});

describe("the directory page uses the search", () => {
  const page = readFileSync("src/pages/Professionals/Professionals.jsx", "utf8");
  const css = readFileSync("src/pages/Professionals/professionals.css", "utf8");

  it("filters the loaded rows and renders the filtered list", () => {
    expect(page).toContain("const shown = filterProfessionals(rows, q);");
    expect(page).toContain("{shown.map(r =>");
  });

  it("says when nothing matched instead of showing the empty-directory message", () => {
    expect(page).toContain('tx("مفيش حد بالكلمة دي")');
    expect(css).toContain(".pro-search");
  });
});
