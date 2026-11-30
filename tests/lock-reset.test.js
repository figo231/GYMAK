import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resetForgottenPin, LOCK_RESET_ROUTE } from "../src/lib/lockReset";

function harness() {
  const calls = [];
  const deps = {
    wipe: async () => { calls.push("wipe"); },
    clearPin: () => { calls.push("clearPin"); },
    resetStore: () => { calls.push("resetStore"); },
    signOut: async () => { calls.push("signOut"); return { error: null }; },
    signOutLocal: async () => { calls.push("signOutLocal"); return { error: null }; },
    navigate: (to) => { calls.push("navigate:" + to); },
  };
  return { calls, deps };
}

describe("forgot-PIN recovery signs the device out", () => {
  it("wipes, signs out, drops the PIN and lands on login in that order", async () => {
    const { calls, deps } = harness();
    const r = await resetForgottenPin(deps);
    expect(r.ok).toBe(true);
    expect(calls).toEqual(["wipe", "signOut", "clearPin", "resetStore", "navigate:" + LOCK_RESET_ROUTE]);
    expect(LOCK_RESET_ROUTE).toBe("/auth/login");
  });

  it("changes nothing when the wipe fails, so the lock stays as it was", async () => {
    const { calls, deps } = harness();
    deps.wipe = async () => { calls.push("wipe"); throw new Error("quota"); };
    const r = await resetForgottenPin(deps);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("wipe");
    expect(typeof r.message).toBe("string");
    expect(calls).toEqual(["wipe"]);
  });

  it("falls back to a device-only sign-out when the server revoke fails", async () => {
    const { calls, deps } = harness();
    deps.signOut = async () => { calls.push("signOut"); return { error: new Error("offline") }; };
    const r = await resetForgottenPin(deps);
    expect(r.ok).toBe(true);
    expect(calls).toEqual(["wipe", "signOut", "signOutLocal", "clearPin", "resetStore", "navigate:" + LOCK_RESET_ROUTE]);
  });

  it("keeps the PIN and does not navigate when no sign-out goes through", async () => {
    const { calls, deps } = harness();
    deps.signOut = async () => { calls.push("signOut"); throw new Error("network"); };
    deps.signOutLocal = async () => { calls.push("signOutLocal"); return { error: new Error("no session") }; };
    const r = await resetForgottenPin(deps);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("signout");
    expect(calls).toEqual(["wipe", "signOut", "signOutLocal"]);
    expect(calls).not.toContain("clearPin");
  });
});

describe("wiring", () => {
  const lock = readFileSync("src/components/LockScreen.jsx", "utf8");
  const auth = readFileSync("src/hooks/useAuth.jsx", "utf8");
  it("LockScreen uses the recovery flow instead of reopening the app", () => {
    expect(lock).toMatch(/resetForgottenPin/);
    expect(lock).toMatch(/useAuth/);
    expect(lock).toMatch(/scope: "local"/);
    expect(lock).not.toMatch(/assign\("\/profile"\)/);
    expect(lock).not.toMatch(/Store\.resetAllData\(\);\s*window/);
  });
  it("signOut can drop the session locally for the offline fallback", () => {
    expect(auth).toMatch(/options\?\.scope === "local"/);
    expect(auth).toMatch(/scope: "local"/);
  });
});
