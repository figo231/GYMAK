import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { setAdapter, createMemoryAdapter, addPhoto, listPhotos, deletePhoto, countOrphanPhotos, photoOwner } from "../src/lib/photos/photos";
import { setSnapshotAdapter, createSnapMemoryAdapter, listSnapshots, countOrphanSnapshots, createSnapshot, buildMediaExport, downloadCurrent } from "../src/lib/backup";

// The exact rule these tests hold to:
// a row that does not name this account is not this account's to see, export,
// restore, delete or take. Rows with no owner stay stored, unchanged and
// invisible to every account; there is no claim path at all.
const blob = (n = 4) => new Blob([new Uint8Array(n)], { type: "image/jpeg" });
const signIn = (id) => localStorage.setItem("gymak_local_data_owner_v1", id);
const signOut = () => localStorage.removeItem("gymak_local_data_owner_v1");
const stateOf = (name) => JSON.stringify({ profile: { name }, weightLogs: [{}], exerciseLogs: {}, workoutDays: ["2026-12-01"], foodLog: [] });

let photos, snaps;
beforeEach(async () => {
  localStorage.clear();
  photos = createMemoryAdapter();
  snaps = createSnapMemoryAdapter();
  setAdapter(photos);
  setSnapshotAdapter(snaps);
  // Pre-upgrade device: a photo and a snapshot written before the separation, no owner at all.
  await photos.put({ id: "oldA", date: "2025-12-01", pose: "front", blob: blob(), createdAt: 1 });
  await snaps.put({ id: "snapA", ts: 1, kind: "manual", text: stateOf("A"), summary: { workoutDays: 1, weights: 1, foodDays: 0 }, extras: {} });
});

describe("pre-upgrade ownerless rows are never attributed and never exposed", () => {
  it("stay invisible and untouched for every account and for the signed-out scope", async () => {
    for (const who of ["A", "B", null]) {
      if (who) signIn(who); else signOut();
      expect(await listPhotos()).toHaveLength(0);
      expect(await listSnapshots()).toHaveLength(0);
      expect((await buildMediaExport()).photos).toHaveLength(0);
    }
    expect(await photoOwner("oldA")).toBeNull();
    const snap = (await snaps.all()).find((x) => x.id === "snapA");
    expect(snap.owner).toBeUndefined();
    expect(snap.text).toBe(stateOf("A"));
    expect(snap.summary.workoutDays).toBe(1);
  });

  it("are counted so the person is told they are still there, and nothing else happens", async () => {
    signIn("B");
    expect(await countOrphanPhotos()).toBe(1);
    expect(await countOrphanSnapshots()).toBe(1);
    expect(await listPhotos()).toHaveLength(0);
    expect(await listSnapshots()).toHaveLength(0);
    // reading them did not write an owner onto anything
    expect((await photos.all()).find((x) => x.id === "oldA").owner).toBeUndefined();
  });

  it("cannot be deleted by any account", async () => {
    signIn("B");
    await expect(deletePhoto("oldA")).rejects.toThrow("photo_not_yours");
    signIn("A");
    await expect(deletePhoto("oldA")).rejects.toThrow("photo_not_yours");
    expect((await photos.all()).find((x) => x.id === "oldA").blob.size).toBe(4);
  });
});

describe("no claim path ships", () => {
  const photosSrc = readFileSync("src/lib/photos/photos.js", "utf8");
  const backupSrc = readFileSync("src/lib/backup.js", "utf8");
  const photosPage = readFileSync("src/pages/Photos/Photos.jsx", "utf8");
  const backupsPage = readFileSync("src/pages/Profile/Backups.jsx", "utf8");

  it("the storage modules expose no claim function", () => {
    expect(photosSrc).not.toMatch(/claimOrphan/);
    expect(backupSrc).not.toMatch(/claimOrphan/);
    expect(photosSrc).not.toMatch(/function claim/);
    expect(backupSrc).not.toMatch(/function claim/);
  });

  it("neither screen offers a claim button", () => {
    for (const page of [photosPage, backupsPage]) {
      expect(page).not.toMatch(/claimOrphan/);
      expect(page).not.toContain("دي صوري");
      expect(page).not.toContain("دي نسخي");
      expect(page).not.toContain("ضيفها لحسابي");
    }
    // they only say the old rows are still saved and hidden
    expect(photosPage).toContain('data-testid="photo-legacy-note"');
    expect(backupsPage).toContain('data-testid="snapshot-legacy-note"');
  });
});

describe("two accounts on one phone: each one sees only its own data", () => {
  it("B cannot view, export, restore or delete what A created", async () => {
    signIn("A");
    await addPhoto(blob(6), { date: "2026-02-02", pose: "side" });
    localStorage.setItem("gymak_state_v1", stateOf("A"));
    const snap = await createSnapshot("manual");
    expect(snap.owner).toBe("A");
    expect((await listPhotos()).map((p) => p.date)).toEqual(["2026-02-02"]);
    expect(await listSnapshots()).toHaveLength(1);

    // A signs out, then B signs in on the same device.
    signOut();
    expect(await listPhotos()).toHaveLength(0);
    signIn("B");
    expect(await listPhotos()).toHaveLength(0);
    expect(await listSnapshots()).toHaveLength(0);
    expect((await buildMediaExport()).photos).toHaveLength(0);
    await expect(deletePhoto(snap.id)).rejects.toThrow("photo_not_yours");
    const aPhoto = (await photos.all()).find((x) => x.date === "2026-02-02");
    await expect(deletePhoto(aPhoto.id)).rejects.toThrow("photo_not_yours");

    // A's rows are still exactly there, untouched.
    const kept = (await snaps.all()).find((x) => x.id === snap.id);
    expect(kept.owner).toBe("A");
    expect(kept.text).toBe(stateOf("A"));
    expect((await photos.all()).find((x) => x.date === "2026-02-02").blob.size).toBe(6);

    // and they come back to A alone.
    signIn("A");
    expect((await listPhotos()).map((p) => p.date)).toEqual(["2026-02-02"]);
    expect((await listSnapshots()).map((s) => s.id)).toEqual([snap.id]);
  });

  it("the state file export under B carries B's state, never A's", async () => {
    signIn("A");
    localStorage.setItem("gymak_state_v1", stateOf("A"));
    signIn("B");
    localStorage.setItem("gymak_state_v1", stateOf("B"));
    let captured = null;
    const realCreate = URL.createObjectURL;
    URL.createObjectURL = (b) => { captured = b; return "blob:x"; };
    downloadCurrent();
    URL.createObjectURL = realCreate;
    const text = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(r.error);
      r.readAsText(captured);
    });
    expect(text).toContain('"name":"B"');
    expect(text).not.toContain('"name":"A"');
  });
});
