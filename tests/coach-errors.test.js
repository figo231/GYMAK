import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { userFacingError } from "../src/lib/coach/errors";

const fallback = "حاول تاني.";

describe("coach error messages", () => {
  it("keeps our own Arabic messages instead of a generic line", () => {
    expect(userFacingError(new Error("إيميل غير صحيح"), fallback)).toBe("إيميل غير صحيح");
    expect(userFacingError(new Error("  مينفعش تدعو نفسك  "), fallback)).toBe("مينفعش تدعو نفسك");
  });
  it("never shows technical messages", () => {
    expect(userFacingError(new Error("duplicate key value violates unique constraint"), fallback)).toBe(fallback);
    expect(userFacingError(new Error("Failed to fetch"), fallback)).toBe(fallback);
    expect(userFacingError(new Error("timeout"), fallback)).toBe(fallback);
    expect(userFacingError(null, fallback)).toBe(fallback);
    expect(userFacingError(undefined, fallback)).toBe(fallback);
    expect(userFacingError({}, fallback)).toBe(fallback);
    expect(userFacingError(new Error("   "), fallback)).toBe(fallback);
  });
});

describe("coach screen wiring", () => {
  const src = readFileSync("src/pages/Coach/Coach.jsx", "utf8");
  it("uses the shared helper and guards against double taps", () => {
    expect(src).toMatch(/userFacingError/);
    expect(src).toMatch(/pendingAction/);
    expect(src).toMatch(/disabled=\{!!pendingAction|disabled=\{pendingAction/);
  });
  it("asks before revoking a coach link", () => {
    expect(src).toMatch(/confirmAsync/);
    expect(src).toMatch(/revoke\(id\)[\s\S]{0,400}confirmAsync/);
  });
});

describe("share failures reach the user", () => {
  const profile = readFileSync("src/pages/Profile/Profile.jsx", "utf8");
  const meal = readFileSync("src/pages/Food/MealPlan.jsx", "utf8");
  it("profile share button reports a failed share instead of doing nothing", () => {
    expect(profile).toMatch(/r === "failed"[\s\S]{0,80}معرفناش نشارك اللينك/);
  });
  it("weekly shopping list share reports a failed share", () => {
    expect(meal).toMatch(/r==='failed'[\s\S]{0,80}معرفناش نشارك القائمة/);
  });
});

describe("owner content toggle", () => {
  const src = readFileSync("src/pages/Owner/OwnerPanel.jsx", "utf8");
  it("does not fire twice on a double tap", () => {
    expect(src).toMatch(/busyRow/);
    expect(src).toMatch(/disabled=\{!!busyRow\}/);
  });
});
