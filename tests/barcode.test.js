import { beforeEach, describe, it, expect, vi } from "vitest";
import { validBarcode, parseProduct, itemFor, lookupBarcode, rememberProduct, cachedProduct, barcodeCacheSize, clearBarcodeCache } from "../src/lib/barcode";
const ok = { status: 1, product: { product_name: "Biscuit", brands: "Brand A, B", nutriments: { "energy-kcal_100g": 480, proteins_100g: 6.25, carbohydrates_100g: 70, fat_100g: 19 }, serving_quantity: "40" } };
describe("barcode", () => {
  beforeEach(() => { localStorage.clear(); clearBarcodeCache(); });
  it("checksum", () => {
    expect(validBarcode("5449000000996")).toBe("5449000000996");
    expect(validBarcode("5449000000997")).toBeNull();
    expect(validBarcode("96385074")).toBe("96385074");
    expect(validBarcode("123")).toBeNull();
    expect(validBarcode("abcdefghijklm")).toBeNull();
  });
  it("parses products, falls back to kJ, rejects incomplete", () => {
    const p = parseProduct(ok);
    expect(p).toMatchObject({ name: "Biscuit", brand: "Brand A", serving: 40, per100: { kcal: 480, protein: 6.3 } });
    expect(parseProduct({ status: 1, product: { product_name: "X", nutriments: { energy_100g: 418.4 } } }).per100.kcal).toBe(100);
    expect(parseProduct({ status: 0 })).toBeNull();
    expect(parseProduct({ status: 1, product: { product_name: "X", nutriments: {} } })).toBeNull();
    expect(parseProduct({ status: 1, product: { nutriments: { "energy-kcal_100g": 1 } } })).toBeNull();
  });
  it("scales by grams and rejects bad grams", () => {
    const it = itemFor(parseProduct(ok), 40);
    expect(it).toMatchObject({ grams: 40, kcal: 192, carbs: 28, fat: 7.6 });
    expect(itemFor(parseProduct(ok), 0)).toBeNull();
    expect(itemFor(parseProduct(ok), 99999)).toBeNull();
  });
  it("lookup handles ok, 404 and network failure", async () => {
    // Each case starts with an empty device cache, because a successful lookup now saves
    // the product and the next call would be served from it.
    expect((await lookupBarcode("5449000000996", async () => ({ ok: true, json: async () => ok }))).ok).toBe(true);
    clearBarcodeCache();
    expect((await lookupBarcode("5449000000996", async () => ({ ok: true, json: async () => ({ status: 0 }) }))).error).toBe("notfound");
    clearBarcodeCache();
    expect((await lookupBarcode("5449000000996", async () => { throw new Error("x"); })).error).toBe("network");
    clearBarcodeCache();
    expect((await lookupBarcode("1234567890123", async () => ({}))).error).toBe("invalid");
  });
});

const ean = (prefix) => {
  const body = String(prefix).padStart(12, "0");
  const d = body.split("").map(Number).reverse();
  let sum = 0;
  d.forEach((x, i) => { sum += x * (i % 2 === 0 ? 3 : 1); });
  return body + ((10 - (sum % 10)) % 10);
};

describe("barcode cache on the device", () => {
  beforeEach(() => { localStorage.clear(); clearBarcodeCache(); });
  it("serves a scanned product again with no network", async () => {
    let calls = 0;
    const online = async () => { calls += 1; return { ok: true, json: async () => ok }; };
    const first = await lookupBarcode("5449000000996", online);
    expect(first).toMatchObject({ ok: true, cached: false });
    expect(calls).toBe(1);
    const off = async () => { calls += 1; throw new Error("offline"); };
    const second = await lookupBarcode("5449000000996", off);
    expect(second).toMatchObject({ ok: true, cached: true });
    expect(second.product.per100.kcal).toBe(480);
    expect(calls).toBe(1);
  });

  it("refreshes a copy older than ninety days", async () => {
    rememberProduct("5449000000996", parseProduct(ok), Date.now() - 91 * 24 * 60 * 60 * 1000);
    const fresher = { status: 1, product: { product_name: "Biscuit", nutriments: { "energy-kcal_100g": 400 } } };
    const r = await lookupBarcode("5449000000996", async () => ({ ok: true, json: async () => fresher }));
    expect(r).toMatchObject({ ok: true, cached: false });
    expect(r.product.per100.kcal).toBe(400);
    expect(cachedProduct("5449000000996").per100.kcal).toBe(400);
  });

  it("falls back to the saved copy when the network fails or the product is gone", async () => {
    rememberProduct("5449000000996", parseProduct(ok), Date.now() - 91 * 24 * 60 * 60 * 1000);
    const gone = await lookupBarcode("5449000000996", async () => ({ ok: true, json: async () => ({ status: 0 }) }));
    expect(gone).toMatchObject({ ok: true, cached: true });
    const down = await lookupBarcode("5449000000996", async () => { throw new Error("x"); });
    expect(down).toMatchObject({ ok: true, cached: true });
  });

  it("says offline rather than network when the device has no connection", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const r = await lookupBarcode("5449000000996", async () => { throw new Error("x"); });
    expect(r.error).toBe("offline");
    vi.unstubAllGlobals();
  });

  it("keeps at most three hundred products, dropping the oldest", () => {
    for (let i = 0; i < 305; i += 1) rememberProduct(ean("5449000000" + String(i).padStart(2, "0")), parseProduct(ok), 1000 + i);
    expect(barcodeCacheSize()).toBe(300);
    expect(cachedProduct(ean("544900000000"))).toBeNull();
    expect(cachedProduct(ean("5449000000304"))).not.toBeNull();
  });
});
