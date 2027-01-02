import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import changelog from "../src/data/changelog.json";

const page = readFileSync("src/pages/WhatsNew/WhatsNew.jsx", "utf8");
const router = readFileSync("src/router.jsx", "utf8");

describe("what's new page", () => {
  it("lists every release, newest first, with no duplicates", () => {
    const versions = changelog.releases.map((r) => r.version);
    expect(new Set(versions).size).toBe(versions.length);
    for (const v of versions) expect(v).toMatch(/^web-\d{6}( · web-\d{6})?$/);
    const dates = changelog.releases.map((r) => r.date);
    for (let i = 1; i < dates.length; i += 1) expect(dates[i - 1] >= dates[i]).toBe(true);
  });
  it("the newest entry is the newest release we published", () => {
    // Guards against the page silently drifting: the release list is data, so a
    // new OTA publish must add its line here in the same change.
    const newest = changelog.releases[0];
    expect(newest.version).toContain("web-290061");
    expect(newest.date).toBe("2027-01-02");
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
