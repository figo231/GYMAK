import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import cards from "../src/data/scienceCards.json";
import { WOMEN_NOTES } from "../src/lib/content/womenNotes";

const landing = JSON.parse(readFileSync("public/landing/science-data.json", "utf8"));
const lib = readFileSync("src/pages/Science/ScienceLibrary.jsx", "utf8");
const link = readFileSync("src/components/ScienceLink.jsx", "utf8");

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.jsx?$/.test(f)) out.push(p);
  }
  return out;
}
const sources = walk("src");

describe("in-app science links", () => {
  it("ships the same cards as the welcome page, bundled with the app", () => {
    expect(cards).toEqual(landing);
    expect(cards.length).toBeGreaterThan(40);
  });
  it("works offline: the library imports its data and never fetches", () => {
    expect(lib).toContain('import cards from "../../data/scienceCards.json"');
    expect(lib).not.toMatch(/\bfetch\s*\(/);
    expect(lib).not.toContain("science-data.json");
  });
  it("every in-app link points at a card that exists", () => {
    const ids = new Set(cards.map((c) => c.id));
    const used = new Set();
    for (const f of sources) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(/<ScienceLink[^>]*cardId="([^"]+)"/g)) used.add(m[1]);
      for (const m of text.matchAll(/cardId:\s*"([^"]+)"/g)) used.add(m[1]);
    }
    expect(used.size).toBeGreaterThanOrEqual(4);
    for (const id of used) expect(ids.has(id), id).toBe(true);
    for (const n of WOMEN_NOTES) expect(ids.has(n.cardId), n.id).toBe(true);
  });
  it("the link opens the card inside the app, not an outside page", () => {
    expect(link).toContain('to={"/science?card="');
    expect(link).not.toContain("http");
  });
  it("the card list highlights the linked card", () => {
    expect(lib).toContain("is-focus");
    expect(lib).toContain('new URLSearchParams(loc.search).get("card")');
  });
});
