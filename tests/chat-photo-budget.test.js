import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/supabaseClient", () => ({ supabase: null }));
vi.mock("../src/lib/imageCompress", () => ({
  compressImageToBlob: vi.fn(async (_file, dim) => {
    // A fake encoder: bigger dimensions give bigger output, exactly like JPEG.
    const size = globalThis.__sizes?.[dim] ?? 90000;
    return new Blob([new Uint8Array(size)], { type: "image/jpeg" });
  }),
}));

import {
  PHOTO_MAX,
  PHOTO_SEND_MAX,
  PHOTO_STEPS,
  prepareChatPhoto,
  sendPhoto,
  photoSendError,
} from "../src/lib/chatPhotos";

const file = () => new File([new Uint8Array(10)], "meal.jpg", { type: "image/jpeg" });

beforeEach(() => { globalThis.__sizes = undefined; });

describe("a chat photo is squeezed to what the free budget can carry", () => {
  it("keeps the server cap for reading and uses a smaller cap for sending", () => {
    expect(PHOTO_MAX).toBe(204800);
    expect(PHOTO_SEND_MAX).toBeLessThan(PHOTO_MAX);
    expect(PHOTO_SEND_MAX).toBe(140000);
  });

  it("tries a sharp photo first and steps down only until it fits", () => {
    expect(PHOTO_STEPS[0]).toEqual([1280, 0.7]);
    expect(PHOTO_STEPS.length).toBeGreaterThan(4);
    const dims = PHOTO_STEPS.map(([d]) => d);
    expect([...dims].sort((a, b) => b - a)).toEqual(dims);
  });

  it("takes the first step under the send cap instead of the first one that renders", async () => {
    globalThis.__sizes = { 1280: 190000, 1120: 150000, 960: 120000, 840: 90000, 720: 70000, 620: 50000 };
    const blob = await prepareChatPhoto(file());
    expect(blob.size).toBe(120000);
    expect(blob.size).toBeLessThanOrEqual(PHOTO_SEND_MAX);
  });

  it("refuses a photo that never gets small enough, with the smaller number in the message", async () => {
    globalThis.__sizes = { 1280: 400000, 1120: 300000, 960: 250000, 840: 220000, 720: 200000, 620: 190000 };
    await expect(prepareChatPhoto(file())).rejects.toThrow("photo_too_large");
    expect(photoSendError(new Error("photo_too_large"), false)).toContain("140");
    expect(photoSendError(new Error("photo_too_large"), true)).toContain("140");
  });

  it("will not upload a blob above the send cap", async () => {
    const big = new Blob([new Uint8Array(PHOTO_SEND_MAX + 1)], { type: "image/jpeg" });
    await expect(sendPhoto("u1", "t1", "n1", big)).rejects.toThrow("invalid_photo");
  });

  it("a photo sent before this change still fits the reading cap", () => {
    const oldPhoto = new Blob([new Uint8Array(190000)], { type: "image/jpeg" });
    expect(oldPhoto.size).toBeLessThanOrEqual(PHOTO_MAX);
    expect(oldPhoto.size).toBeGreaterThan(PHOTO_SEND_MAX);
  });
});
