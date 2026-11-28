import { describe, expect, it, beforeEach } from "vitest";
import { RESET_KEYS, RESET_DBS, clearLocalData } from "../src/lib/profileLogic";
import { snapshotNow, STATE_KEY } from "../src/lib/backup";
import { passwordResetCooldownLeft, PASSWORD_RESET_COOLDOWN_MS } from "../src/lib/authLogic";

beforeEach(() => localStorage.clear());

describe("reset coverage (shared-device wipe)", () => {
  it("wipes every personal-data key, not only the main state", async () => {
    const personal = [
      "gymak_state_v1", "gymak_measure_v1", "gymak_water_v1", "gymak_rest_v1",
      "gymak_challenge30_v1", "gymak_weekly_challenge_v1", "gymak_weekly_report_v1",
      "gymak_inbox_v1", "gymak_inbox_dismissed_v1", "gymak_crash_buffer_v1",
      "gymak_remote_content_v1", "gymak_migration_snapshot_v1", "gymak_before_import_v1",
    ];
    personal.forEach((k) => localStorage.setItem(k, "{}"));
    // identity, theme and sync bookkeeping deliberately survive a wipe
    localStorage.setItem("gymak_theme_pref", "dark");
    localStorage.setItem("gymak_device_id_v1", "dev-1");
    localStorage.setItem("gymak_sync_state_v1", "{}");
    await clearLocalData(localStorage, null);
    for (const k of personal) expect(localStorage.getItem(k), k).toBeNull();
    expect(localStorage.getItem("gymak_theme_pref")).toBe("dark");
    expect(localStorage.getItem("gymak_device_id_v1")).toBe("dev-1");
    expect(localStorage.getItem("gymak_sync_state_v1")).toBe("{}");
  });

  it("deletes the backups IndexedDB along with the photo databases", async () => {
    const deleted = [];
    const fakeIdb = {
      deleteDatabase(name) {
        deleted.push(name);
        const req = {};
        setTimeout(() => req.onsuccess && req.onsuccess(), 0);
        return req;
      },
    };
    await clearLocalData(localStorage, fakeIdb);
    expect(deleted.sort()).toEqual([...RESET_DBS].sort());
    expect(deleted).toContain("gymak-backups");
  });

  it("RESET_LISTS stay explicit: no auth/session keys creep in", () => {
    for (const k of [...RESET_KEYS, ...RESET_DBS]) {
      expect(k.startsWith("sb-")).toBe(false);
      expect(k).not.toContain("auth");
    }
  });
});

describe("snapshotNow honest outcomes", () => {
  it("reports no-data when there is nothing saved", async () => {
    expect((await snapshotNow()).reason).toBe("no-data");
  });
  it("reports no-data when the state has no meaningful activity", async () => {
    localStorage.setItem(STATE_KEY, JSON.stringify({ workoutDays: [], weightLogs: [], foodLog: [] }));
    expect((await snapshotNow()).reason).toBe("no-data");
  });
  it("reports storage (not no-data) when the device refuses the write", async () => {
    localStorage.setItem(STATE_KEY, JSON.stringify({ workoutDays: ["2026-11-28"], weightLogs: [], foodLog: [] }));
    // jsdom has no IndexedDB, so the write must fail and be reported as storage
    expect(typeof indexedDB).toBe("undefined");
    const r = await snapshotNow();
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("storage");
  });
});

describe("password reset cooldown", () => {
  it("allows the first request and throttles repeats within 30s", () => {
    const t = 1_000_000;
    expect(passwordResetCooldownLeft(0, t)).toBe(0);
    expect(passwordResetCooldownLeft(undefined, t)).toBe(0);
    expect(passwordResetCooldownLeft(NaN, t)).toBe(0);
    expect(passwordResetCooldownLeft(t, t)).toBe(Math.ceil(PASSWORD_RESET_COOLDOWN_MS / 1000));
    expect(passwordResetCooldownLeft(t, t + 10_000)).toBe(20);
    expect(passwordResetCooldownLeft(t, t + PASSWORD_RESET_COOLDOWN_MS)).toBe(0);
    expect(passwordResetCooldownLeft(t, t + 60_000)).toBe(0);
  });
});
