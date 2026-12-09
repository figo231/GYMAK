import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import changelog from "../src/data/changelog.json";

const page = readFileSync("src/pages/WhatsNew/WhatsNew.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");

describe("what's new page", () => {
  it("lists every release, newest first", () => {
    expect(changelog.releases.map((r) => r.version)).toEqual(["web-290027", "web-290026", "web-290025", "web-290024", "web-290023", "web-290022", "web-290021", "web-290020", "web-290019", "web-290018"]);
  });
  it("every release has dated Arabic and English lines of the same length", () => {
    for (const r of changelog.releases) {
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Array.isArray(r.ar)).toBe(true);
      expect(r.ar.length).toBeGreaterThan(0);
      expect(r.en.length).toBe(r.ar.length);
      for (const line of [...r.ar, ...r.en]) expect(line.trim().length).toBeGreaterThan(8);
    }
  });
  it("no em dashes and no placeholders in the copy", () => {
    const all = JSON.stringify(changelog);
    expect(all).not.toContain("\u2014");
    expect(all).not.toContain("TODO");
    expect(all.toLowerCase()).not.toContain("lorem");
  });
  it("reads the file instead of hardcoding entries, and ships no network call", () => {
    expect(page).toContain('import changelog from "../../data/changelog.json"');
    expect(page).not.toMatch(/\bfetch\s*\(/);
    expect(router).toContain('path: "/whats-new"');
    expect(router).toContain('path: "/science"');
  });
});
