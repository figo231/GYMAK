// @vitest-environment node
// The OTA manifest must carry a real runway. Regression guard for the signer's
// expiry: it used to be a fixed 7 days, which meant each publish only moved the
// deadline by however long the gap between publishes was.
import { describe, it, expect } from "vitest";
import { generateKeyPairSync, createPublicKey, verify } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const DAY_MS = 86400000;
const VERSION = "web-999999";
const DIST_URL = `https://github.com/figo231/GYMAK/releases/download/${VERSION}/bundle.zip`;

function sign() {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  const dir = mkdtempSync(path.join(tmpdir(), "ota-sign-"));
  const input = path.join(dir, "exact.zip");
  writeFileSync(input, Buffer.from("bundle-bytes-for-expiry-test"));
  const out = path.join(dir, "rel");
  const startedAt = Date.now();
  const res = spawnSync(
    process.execPath,
    ["scripts/ota/sign-bundle.mjs", input, out, VERSION, "29", "sideload", DIST_URL],
    { env: { ...process.env, GYMAK_OTA_PRIVATE_KEY: privateKey }, encoding: "utf8" }
  );
  return { res, out, publicKey, startedAt, finishedAt: Date.now() };
}

describe("OTA signer expiry", () => {
  it("writes a manifest that expires 30 days out, not 7", () => {
    const { res, out, startedAt, finishedAt } = sign();
    expect(res.status, res.stderr).toBe(0);
    const envelope = JSON.parse(readFileSync(path.join(out, "stable.json"), "utf8"));
    const payload = JSON.parse(Buffer.from(envelope.payload, "base64").toString("utf8"));
    const expires = Date.parse(payload.expiresAt);
    const days = (expires - startedAt) / DAY_MS;
    expect(Number.isNaN(expires)).toBe(false);
    expect(days).toBeGreaterThan(29.99);
    expect(days).toBeLessThanOrEqual(30.01);
    // the old 7-day window must not come back
    expect(days).toBeGreaterThan(8);
    expect(expires).toBeGreaterThan(finishedAt);
  });

  it("keeps the rest of the manifest and the signature intact", () => {
    const { res, out, publicKey } = sign();
    expect(res.status, res.stderr).toBe(0);
    const envelope = JSON.parse(readFileSync(path.join(out, "stable.json"), "utf8"));
    const payload = JSON.parse(Buffer.from(envelope.payload, "base64").toString("utf8"));
    expect(payload.schema).toBe(1);
    expect(payload.enabled).toBe(true);
    expect(payload.version).toBe(VERSION);
    expect(payload.nativeBuild).toBe(29);
    expect(payload.channel).toBe("sideload");
    expect(payload.url).toBe(DIST_URL);
    expect(payload.checksum).toHaveLength(512);
    const ok = verify(
      "sha256",
      Buffer.from(envelope.payload, "base64"),
      createPublicKey(publicKey),
      Buffer.from(envelope.signature, "base64")
    );
    expect(ok).toBe(true);
  });
});
