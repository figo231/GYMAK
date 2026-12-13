import { describe, it, expect, beforeEach } from "vitest";
import { setAdapter, createMemoryAdapter, addPhoto, listPhotos, deletePhoto, countOrphanPhotos, clearPhotos, MAX_PHOTOS } from "../src/lib/photos/photos";
import { listSnapshots, createSnapshot, snapshotNow, buildMediaExport, importMedia, validateMedia, validateBackup, restoreText, prune, isMeaningful, summarize } from "../src/lib/backup";

const blob = (n = 3) => new Blob([new Uint8Array(n)], { type: "image/jpeg" });
const owner = (id) => localStorage.setItem("gymak_local_data_owner_v1", id);
const stash = (id) => localStorage.setItem(`gymak_account_stash_v1:${id}:1`, JSON.stringify({ owner: id, created: 1, data: {} }));

describe("progress photos are per account", () => {
  beforeEach(() => { localStorage.clear(); setAdapter(createMemoryAdapter()); });

  it("account A cannot read account B's photos, and neither is lost", async () => {
    owner("A");
    await addPhoto(blob(), { date: "2026-01-01", pose: "front" });
    await addPhoto(blob(), { date: "2026-01-02", pose: "side" });
    owner("B");
    expect(await listPhotos()).toHaveLength(0);
    await addPhoto(blob(), { date: "2026-03-01", pose: "back" });
    expect((await listPhotos()).map((p) => p.date)).toEqual(["2026-03-01"]);
    owner("A");
    expect((await listPhotos()).map((p) => p.date)).toEqual(["2026-01-02", "2026-01-01"]);
  });

  it("one account cannot delete another account's photo", async () => {
    owner("A");
    const rec = await addPhoto(blob(), { date: "2026-01-01" });
    owner("B");
    await expect(deletePhoto(rec.id)).rejects.toThrow("photo_not_yours");
    owner("A");
    expect(await listPhotos()).toHaveLength(1);
  });

  it("the 200-photo cap counts only the account's own photos", async () => {
    owner("A");
    for (let i = 0; i < 5; i++) await addPhoto(blob(1), { date: "2026-01-01" });
    owner("B");
    for (let i = 0; i < MAX_PHOTOS - 1; i++) await addPhoto(blob(1), { date: "2026-01-02" });
    await addPhoto(blob(1), { date: "2026-01-03" });
    await expect(addPhoto(blob(1))).rejects.toThrow("photo-limit");
    owner("A");
    expect(await listPhotos()).toHaveLength(5);
  });

  it("photos from before the separation are kept, untouched and hidden from every account", async () => {
    const adapter = createMemoryAdapter();
    setAdapter(adapter);
    await adapter.put({ id: "old1", date: "2025-12-01", pose: "front", blob: blob(), createdAt: 1 });
    owner("B");
    stash("A");
    expect(await listPhotos()).toHaveLength(0);
    expect(await countOrphanPhotos()).toBe(1);
    // still stored, untouched, and still nobody's to claim
    const kept = (await adapter.all()).find((r) => r.id === "old1");
    expect(kept.blob).toBeTruthy();
    expect(kept.owner).toBeUndefined();
    expect(await countOrphanPhotos()).toBe(1);
  });

  it("photos from before the separation are never attributed on their own, even with one account", async () => {
    const adapter = createMemoryAdapter();
    setAdapter(adapter);
    await adapter.put({ id: "old1", date: "2025-12-01", pose: "front", blob: blob(), createdAt: 1 });
    owner("A");
    expect(await listPhotos()).toHaveLength(0);
    expect(await countOrphanPhotos()).toBe(1);
    // the row keeps its bytes and gains no owner until someone says it is theirs
    expect((await adapter.all()).find((r) => r.id === "old1").owner).toBeUndefined();
  });

  it("clearing one account's photos leaves the other account's alone", async () => {
    owner("A");
    await addPhoto(blob(), { date: "2026-01-01" });
    owner("B");
    await addPhoto(blob(), { date: "2026-02-01" });
    expect(await clearPhotos("A")).toBe(1);
    expect(await listPhotos()).toHaveLength(1);
    owner("A");
    expect(await listPhotos()).toHaveLength(0);
  });
});

describe("local snapshots are per account", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("gymak_state_v1", JSON.stringify({ profile: {}, weightLogs: [{}], exerciseLogs: {}, workoutDays: ["2026-12-01"], foodLog: [] }));
  });

  it("prune keeps five per kind, per account list", () => {
    const list = [...Array(8)].map((_, i) => ({ id: "a" + i, ts: i, kind: "auto" }));
    expect(prune(list).map((x) => x.id)).toEqual(["a7", "a6", "a5", "a4", "a3"]);
  });

  it("water or measurement-only data is worth a snapshot", () => {
    const state = JSON.stringify({ profile: {}, weightLogs: [], exerciseLogs: {}, workoutDays: [], foodLog: [] });
    expect(isMeaningful(summarize(state), null)).toBe(false);
    expect(isMeaningful(summarize(state), { water: { goal: 2500, days: { "2026-12-13": 1000 } } })).toBe(true);
    expect(isMeaningful(summarize(state), { measurements: [{ date: "2026-12-13", waist: 80 }] })).toBe(true);
    localStorage.setItem("gymak_water_v1", JSON.stringify({ goal: 2500, days: { "2026-12-13": 750 } }));
    localStorage.removeItem("gymak_state_v1");
    return expect(snapshotNow("manual").then((r) => r.reason)).resolves.toBe("no-data");
  });

  it("a water-only day still gets a manual snapshot", async () => {
    localStorage.removeItem("gymak_state_v1");
    localStorage.setItem("gymak_state_v1", JSON.stringify({ profile: {}, weightLogs: [], exerciseLogs: {}, workoutDays: [], foodLog: [] }));
    localStorage.setItem("gymak_water_v1", JSON.stringify({ goal: 2500, days: { "2026-12-13": 750 } }));
    const r = await snapshotNow("manual");
    // IndexedDB is not available in this environment: the call must still say
    // "storage", never "no data", because there IS data now.
    expect(r.ok || r.reason === "storage").toBe(true);
  });
});

describe("optional photos and challenge file", () => {
  beforeEach(() => { localStorage.clear(); setAdapter(createMemoryAdapter()); });

  it("exports and imports photos and the challenge for one account", async () => {
    owner("A");
    await addPhoto(blob(4), { date: "2026-01-05", pose: "side" });
    localStorage.setItem("gymak_challenge30_v1", JSON.stringify({ start: "2026-01-01" }));
    const data = await buildMediaExport();
    expect(data.kind).toBe("media");
    expect(data.photos).toHaveLength(1);
    expect(data.photos[0].dataUrl.startsWith("data:")).toBe(true);
    expect(data.challenges.challenge30.start).toBe("2026-01-01");

    const text = JSON.stringify(data);
    expect(validateMedia(text)).toMatchObject({ ok: true, photos: 1, challenges: 1 });
    expect(validateMedia(localStorage.getItem("gymak_state_v1") || "{}").ok).toBe(false);

    owner("B");
    localStorage.removeItem("gymak_challenge30_v1");
    const r = await importMedia(text);
    expect(r.added).toBe(1);
    expect((await listPhotos()).map((p) => p.date)).toEqual(["2026-01-05"]);
    expect(JSON.parse(localStorage.getItem("gymak_challenge30_v1")).start).toBe("2026-01-01");

    // Importing the same file again does not duplicate or delete anything.
    const again = await importMedia(text);
    expect(again.added).toBe(0);
    expect(await listPhotos()).toHaveLength(1);

    owner("A");
    expect(await listPhotos()).toHaveLength(1);
  });

  it("an older backup file without photos still validates and restores", async () => {
    const old = JSON.stringify({ app: "GYMAK", exportedAt: "2026-01-01T00:00:00.000Z", state: { profile: {}, weightLogs: [{}], exerciseLogs: {}, workoutDays: ["2026-01-01"], foodLog: [] }, measurements: null, water: { goal: 2500, days: { "2026-01-01": 500 } } });
    expect(validateBackup(old).ok).toBe(true);
    expect(validateMedia(old).ok).toBe(false);
    localStorage.setItem("gymak_challenge30_v1", JSON.stringify({ start: "2026-02-02" }));
    const r = await restoreText(old);
    expect(r.ok).toBe(true);
    expect(JSON.parse(localStorage.getItem("gymak_water_v1")).days["2026-01-01"]).toBe(500);
    // Old files carry no challenges: what is on the device stays as it was.
    expect(JSON.parse(localStorage.getItem("gymak_challenge30_v1")).start).toBe("2026-02-02");
  });

  it("a photos file is not accepted as a data backup", () => {
    const media = JSON.stringify({ app: "GYMAK", kind: "media", version: 1, photos: [], challenges: {} });
    expect(validateBackup(media).ok).toBe(false);
  });
});
