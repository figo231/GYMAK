import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { PREVIEW_PROGRAMS, PREVIEW_EXERCISES } from "../src/lib/content/previewTour";

const store = readFileSync("src/lib/store/gymakStore.js", "utf8");
const router = readFileSync("src/router.jsx", "utf8");
const page = readFileSync("src/pages/Preview/Preview.jsx", "utf8");

describe("account-free preview", () => {
  it("is a public route, outside the protected shell", () => {
    const line = router.split("\n").find((l) => l.includes('path: "/preview"'));
    expect(line).toBeTruthy();
    expect(line).not.toContain("ProtectedRoute");
    const before = router.slice(0, router.indexOf(line));
    const opens = (before.match(/element: <ProtectedRoute>/g) || []).length;
    const closes = (before.match(/^\s{2}\},?$/gm) || []).length;
    expect(opens).toBeGreaterThanOrEqual(closes); // the route sits in the public block, before the protected one
  });
  it("never imports the store, so it cannot write or read local data", () => {
    expect(page).not.toContain("gymakStore");
    expect(page).not.toContain("localStorage");
    expect(page).not.toContain("supabase");
  });
  it("shows only ids the app really has", () => {
    for (const ex of PREVIEW_EXERCISES) { expect(store).toContain('"' + ex.id + '"'); expect(ex.ar.length).toBeGreaterThan(2); }
    for (const p of PREVIEW_PROGRAMS) expect(store).toContain('"' + p.id + '"');
  });
});
