import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { EN_EXTRA } from "../src/lib/i18n/enExtra";

const profile = readFileSync("src/pages/Profile/Profile.jsx", "utf8");

describe("watch the walkthrough row", () => {
  it("sits in the about group as an external link that opens in a new tab", () => {
    const at = profile.indexOf('tx("شاهد الشرح")');
    expect(at).toBeGreaterThan(-1);
    const block = profile.slice(Math.max(0, at - 700), at);
    expect(block).toContain("WALKTHROUGH_URL");
    expect(block).toContain('target="_blank"');
    expect(block).toContain('rel="noreferrer"');
  });

  it("points at the explainer reel on the app's Instagram", () => {
    const m = profile.match(/const WALKTHROUGH_URL = "([^"]+)";/);
    expect(m).toBeTruthy();
    expect(m[1]).toBe("https://www.instagram.com/gymak_app/reel/DhhyGOuRjau/");
  });

  it("has an English label, so an English account never reads Arabic", () => {
    expect(EN_EXTRA["شاهد الشرح"]).toBe("Watch the walkthrough");
  });
});
