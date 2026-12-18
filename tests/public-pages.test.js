import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const router = readFileSync("src/router.jsx", "utf8");
const app = readFileSync("src/App.jsx", "utf8");
const shell = readFileSync("src/pages/Public/PublicShell.jsx", "utf8");
const lib = readFileSync("src/pages/Public/PublicLibrary.jsx", "utf8");
const upd = readFileSync("src/pages/Public/PublicUpdates.jsx", "utf8");
const pages = [shell, lib, upd].join("\n");

// Links a signed-out visitor can tap: every one must work without a session.
const PUBLIC_TARGETS = ["/welcome", "/library", "/updates", "/preview", "/auth/register", "/auth/login", "/download/GYMAK.apk"];

describe("public promo pages", () => {
  it("are public routes, outside the protected shell", () => {
    const protectedAt = router.indexOf("element: <ProtectedRoute><TabShell />");
    expect(protectedAt).toBeGreaterThan(0);
    for (const path of ['"/library"', '"/updates"']) {
      const i = router.indexOf("path: " + path);
      expect(i, path).toBeGreaterThan(0);
      expect(i, path).toBeLessThan(protectedAt);
    }
  });
  it("leave the protected in-app routes exactly where they were", () => {
    const protectedAt = router.indexOf("element: <ProtectedRoute><TabShell />");
    for (const path of ['"/science"', '"/whats-new"']) {
      expect(router.indexOf("path: " + path), path).toBeGreaterThan(protectedAt);
    }
  });
  it("never touch the store, auth, storage or the network", () => {
    expect(pages).not.toContain("gymakStore");
    expect(pages).not.toContain("useAuth");
    expect(pages).not.toContain("supabase");
    expect(pages).not.toContain("localStorage");
    expect(pages).not.toMatch(/\bfetch\s*\(/);
  });
  it("only link to places that work signed out", () => {
    const targets = new Set();
    for (const m of pages.matchAll(/to="([^"]+)"/g)) targets.add(m[1]);
    for (const m of pages.matchAll(/href=\{?["']([^"']+)["']/g)) targets.add(m[1]);
    expect(targets.size).toBeGreaterThan(3);
    for (const t of targets) expect(PUBLIC_TARGETS, t).toContain(t);
  });
  it("send every visitor back to the welcome page, on mobile too", () => {
    expect(shell).not.toContain('to="/"');
    expect(shell).toContain('<Link to="/welcome" className="pub-brand"');
    expect(shell).toContain('<Link to="/welcome" className="pub-home"');
    const css = readFileSync("src/pages/Public/publicPages.css", "utf8");
    expect(css).toContain(".pub-home{display:inline-flex");
    expect(css).toContain(".pub-home{display:none}");
  });
  it("links both public pages from the one shared welcome page", () => {
    const landing = readFileSync("public/landing.html", "utf8");
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
    expect(vercel.rewrites.some((r) => r.source === "/welcome" && r.destination === "/landing.html")).toBe(true);
    for (const href of ["/library", "/updates"]) {
      expect(landing.split('href="' + href + '"').length - 1, href).toBeGreaterThanOrEqual(3);
    }
  });
  it("carry a real get-the-app call to action", () => {
    expect(shell).toContain('export const APK_HREF = "/download/GYMAK.apk"');
    expect((shell.match(/APK_HREF/g) || []).length).toBeGreaterThanOrEqual(3);
    expect(shell).toContain("/auth/register");
  });
  it("reads the same data files as the app pages", () => {
    expect(lib).toContain('import cards from "../../data/scienceCards.json"');
    expect(upd).toContain('import changelog from "../../data/changelog.json"');
  });
  it("does not let the first-run tour cover them, and keeps it everywhere else", () => {
    expect(app).toContain('const PUBLIC_PROMO_PATHS = ["/library", "/updates", "/preview"]');
    expect(app).toContain("!PUBLIC_PROMO_PATHS.includes(window.location.pathname");
    expect(app).toContain("<Onboarding onFinish={finishOnboarding} />");
  });
});

describe("instagram follow link", () => {
  const ig = readFileSync("src/pages/Public/InstagramLink.jsx", "utf8");
  it("points at the app account and opens in a new tab without leaking the opener", () => {
    expect(ig).toContain('https://instagram.com/gymak_app');
    expect(ig).toContain('target="_blank"');
    expect(ig).toContain('rel="noopener noreferrer"');
  });
  it("is reachable from the shared chrome, the library and the updates page", () => {
    expect(shell).toContain("import InstagramLink");
    expect(lib).toContain("<InstagramLink");
    expect(upd).toContain("<InstagramLink");
  });
  it("draws the mark in currentColor instead of the Instagram gradient", () => {
    const css = readFileSync("src/pages/Public/publicPages.css", "utf8");
    expect(ig).toContain('stroke="currentColor"');
    expect(css).toContain(".pub-ig:hover");
    expect(css).not.toMatch(/#(?:833ab4|fd1d1d|fcb045|e1306c)/i);
  });
});

describe("instagram on the shared landing page", () => {
  const landing = readFileSync("public/landing.html", "utf8");
  it("is the page a promo link actually opens, and it carries the follow link", () => {
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
    expect(vercel.rewrites.some((r) => r.source === "/welcome" && r.destination === "/landing.html")).toBe(true);
    expect(landing).toContain('https://instagram.com/gymak_app');
    expect(landing).toContain('target="_blank"');
    expect(landing).toContain('rel="noopener noreferrer"');
  });
  it("keeps the link outside the desktop-only nav block so phones still see it", () => {
    const navLinksStart = landing.indexOf('<div class="navlinks">');
    const navLinksEnd = landing.indexOf('</div>', navLinksStart);
    const insideLinks = landing.slice(navLinksStart, navLinksEnd);
    expect(insideLinks).not.toContain('instagram.com/gymak_app');
    expect(landing).toContain('class="nav-ig"');
  });
});
