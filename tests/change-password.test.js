import { describe, it, expect, vi } from "vitest";
import { changePasswordFormError, runChangePassword, MIN_PASSWORD } from "../src/lib/authLogic.js";

const ok = { current: "old-password-1", next: "new-password-22", confirm: "new-password-22" };

describe("change password form checks", () => {
  it("accepts a valid form", () => expect(changePasswordFormError(ok)).toBe(""));
  it("needs the current password", () => expect(changePasswordFormError({ ...ok, current: "" })).toBe("need_current"));
  it("rejects a short new password", () => expect(changePasswordFormError({ ...ok, next: "a".repeat(MIN_PASSWORD - 1), confirm: "a".repeat(MIN_PASSWORD - 1) })).toBe("too_short"));
  it("rejects mismatched confirmation", () => expect(changePasswordFormError({ ...ok, confirm: "different-pass-9" })).toBe("mismatch"));
  it("rejects new = current", () => expect(changePasswordFormError({ current: "same-password-1", next: "same-password-1", confirm: "same-password-1" })).toBe("same"));
});

describe("runChangePassword", () => {
  it("verifies the current password first, then updates", async () => {
    const order = [];
    const verify = vi.fn(async () => { order.push("verify"); return { error: null }; });
    const update = vi.fn(async () => { order.push("update"); return { error: null }; });
    const r = await runChangePassword({ verify, update }, ok);
    expect(r).toEqual({ ok: true, code: "" });
    expect(order).toEqual(["verify", "update"]);
    expect(verify).toHaveBeenCalledWith("old-password-1");
    expect(update).toHaveBeenCalledWith("new-password-22");
  });
  it("never updates when the current password is wrong", async () => {
    const update = vi.fn();
    const r = await runChangePassword({ verify: async () => ({ error: { code: "invalid_credentials", message: "Invalid login credentials" } }), update }, ok);
    expect(r.ok).toBe(false);
    expect(r.code).toBe("wrong_current");
    expect(update).not.toHaveBeenCalled();
  });
  it("never calls the server when the form is invalid", async () => {
    const verify = vi.fn(); const update = vi.fn();
    const r = await runChangePassword({ verify, update }, { ...ok, confirm: "x" });
    expect(r.code).toBe("mismatch");
    expect(verify).not.toHaveBeenCalled(); expect(update).not.toHaveBeenCalled();
  });
  it("reports other failures from verify or update", async () => {
    expect((await runChangePassword({ verify: async () => ({ error: { status: 500, message: "boom" } }), update: vi.fn() }, ok)).code).toBe("other");
    expect((await runChangePassword({ verify: async () => ({ error: null }), update: async () => ({ error: { message: "New password should be different" } }) }, ok)).code).toBe("other");
  });
});
