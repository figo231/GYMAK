import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { finishAccountDeletion, DELETED_ROUTE } from "../src/lib/accountDeletion";

function harness() {
  const calls = [];
  return {
    calls,
    deps: {
      wipe: async () => { calls.push("wipe"); },
      resetStore: () => { calls.push("resetStore"); },
      signOut: async () => { calls.push("signOut"); return { error: null }; },
      signOutLocal: async () => { calls.push("signOutLocal"); return { error: null }; },
      navigate: (to) => { calls.push("navigate:" + to); },
    },
  };
}

describe("post-delete device cleanup", () => {
  it("erases the device copy, signs out and lands on login", async () => {
    const { calls, deps } = harness();
    const r = await finishAccountDeletion(deps);
    expect(r.ok).toBe(true);
    expect(calls).toEqual(["wipe", "resetStore", "signOut", "navigate:" + DELETED_ROUTE]);
    expect(DELETED_ROUTE).toBe("/auth/login");
  });

  it("still signs out and leaves the app when the wipe fails", async () => {
    const { calls, deps } = harness();
    deps.wipe = async () => { calls.push("wipe"); throw new Error("blocked"); };
    const r = await finishAccountDeletion(deps);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("wipe");
    expect(typeof r.message).toBe("string");
    expect(calls).toEqual(["wipe", "signOut", "navigate:" + DELETED_ROUTE]);
  });

  it("falls back to a device-only sign-out when the server revoke fails", async () => {
    const { calls, deps } = harness();
    deps.signOut = async () => { calls.push("signOut"); return { error: new Error("offline") }; };
    const r = await finishAccountDeletion(deps);
    expect(r.ok).toBe(true);
    expect(calls).toEqual(["wipe", "resetStore", "signOut", "signOutLocal", "navigate:" + DELETED_ROUTE]);
  });
});

describe("delete-account wiring", () => {
  const src = readFileSync("src/pages/Auth/Account.jsx", "utf8");
  const body = src.slice(src.indexOf("async function handleDeleteAccount"), src.indexOf("function handleExportCsv"));
  it("wipes only after the server deletion succeeded", () => {
    expect(body).toMatch(/finishAccountDeletion/);
    expect(body.indexOf("if (error) throw error")).toBeGreaterThan(-1);
    expect(body.indexOf("if (error) throw error")).toBeLessThan(body.indexOf("finishAccountDeletion"));
    expect(body).toMatch(/clearLocalData/);
  });
  it("no longer leaves the user on a profile page after deleting", () => {
    expect(body).not.toMatch(/navigate\("\/profile"/);
  });
});
