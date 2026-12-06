import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const router = readFileSync("src/router.jsx", "utf8");
const app = readFileSync("src/App.jsx", "utf8");
const shell = readFileSync("src/pages/Public/PublicShell.jsx", "utf8");
const lib = readFileSync("src/pages/Public/PublicLibrary.jsx", "utf8");
const upd = readFileSync("src/pages/Public/PublicUpdates.jsx", "utf8");
const pages = [shell, lib, upd].join("\n");

// Links a signed-out visitor can tap: every one must work without a session.
const PUBLIC_TARGETS = ["/", "/library", "/updates", "/preview", "/auth/register", "/auth/login", "/download/GYMAK.apk"];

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
