import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../public/landing.html"), "utf8");

describe("landing mobile layout", () => {
  it("allows the mobile grid to shrink and sizes the collage within its track", () => {
    const mobile = html.slice(html.indexOf("@media(max-width:800px)"));
    expect(mobile).toContain("grid-template-columns:minmax(0,1fr)");
    expect(mobile).toContain(".hero>*,.big>*{min-width:0}");
    expect(mobile).toMatch(/\.phones\{[^}]*width:100%/);
    expect(mobile).toMatch(/\.phones\{[^}]*overflow:hidden/);
  });
  it("keeps every download button on the stable latest APK link", () => {
    // Top bar, hero and the closing section: the top bar used to scroll to the
    // section instead of downloading, which read as a broken button.
    expect(html.match(/href="\/download\/GYMAK.apk"/g)).toHaveLength(3);
    expect(html).toContain('id="dl" href="/download/GYMAK.apk"');
  });
});
