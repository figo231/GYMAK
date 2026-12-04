import { describe, it, expect, vi } from "vitest";
import { myReferralCode, redeemReferral, pendingReferralXP, claimReferralXP, collectReferralXP, referralErrorText, REFERRAL_XP } from "../src/lib/referrals";

function client(handlers) {
  return { rpc: vi.fn(async (fn, args) => handlers[fn](args)) };
}

describe("referral client", () => {
  it("reads my code from the server", async () => {
    const c = client({ my_referral_code: () => ({ data: "kareem7", error: null }) });
    expect(await myReferralCode(c)).toBe("kareem7");
    expect(c.rpc).toHaveBeenCalledWith("my_referral_code");
  });

  it("normalises what people type before redeeming", async () => {
    const seen = [];
    const c = client({ redeem_referral: (a) => { seen.push(a); return { data: { xp_each: 100, referral_id: "r1" }, error: null }; } });
    const r = await redeemReferral("  @Kareem7 ", c);
    expect(seen[0]).toEqual({ p_code: "kareem7" });
    expect(r).toEqual({ ok: true, xp: 100, id: "r1" });
  });

  it("rejects junk locally instead of asking the server", async () => {
    const c = client({});
    expect(await redeemReferral("", c)).toEqual({ ok: false, error: "invalid_code" });
    expect(await redeemReferral("a b!", c)).toEqual({ ok: false, error: "invalid_code" });
    expect(c.rpc).not.toHaveBeenCalled();
  });

  it("passes the server's refusal through, first line only", async () => {
    const c = client({ redeem_referral: () => ({ data: null, error: { message: "self_referral\nDETAIL: nope" } }) });
    expect(await redeemReferral("kareem7", c)).toEqual({ ok: false, error: "self_referral" });
  });

  it("says it is offline when there is no client", async () => {
    await expect(myReferralCode(null)).rejects.toThrow("offline");
    await expect(pendingReferralXP(null)).rejects.toThrow("offline");
  });

  it("reads what is waiting", async () => {
    const c = client({ my_pending_referral_xp: () => ({ data: { xp: 200, ids: ["r1", "r2"] }, error: null }) });
    expect(await pendingReferralXP(c)).toEqual({ xp: 200, ids: ["r1", "r2"] });
    const empty = client({ my_pending_referral_xp: () => ({ data: null, error: null }) });
    expect(await pendingReferralXP(empty)).toEqual({ xp: 0, ids: [] });
  });

  it("claims before paying, and pays once per confirmed claim", async () => {
    const order = [];
    const c = client({
      my_pending_referral_xp: () => ({ data: { xp: 200, ids: ["r1", "r2"] }, error: null }),
      claim_referral_xp: (a) => { order.push("claim:" + a.p_referral); return { data: true, error: null }; },
    });
    const store = { addBonusXP: (n) => order.push("xp:" + n) };
    expect(await collectReferralXP(store, c)).toBe(2 * REFERRAL_XP);
    expect(order).toEqual(["claim:r1", "claim:r2", "xp:200"]);
  });

  it("never pays twice: a claim the server refuses adds nothing", async () => {
    const c = client({
      my_pending_referral_xp: () => ({ data: { xp: 200, ids: ["r1", "r2"] }, error: null }),
      claim_referral_xp: (a) => ({ data: a.p_referral === "r2", error: null }),
    });
    const paid = [];
    expect(await collectReferralXP({ addBonusXP: (n) => paid.push(n) }, c)).toBe(REFERRAL_XP);
    expect(paid).toEqual([REFERRAL_XP]);
  });

  it("does nothing when there is nothing waiting", async () => {
    const c = client({ my_pending_referral_xp: () => ({ data: { xp: 0, ids: [] }, error: null }) });
    const store = { addBonusXP: vi.fn() };
    expect(await collectReferralXP(store, c)).toBe(0);
    expect(store.addBonusXP).not.toHaveBeenCalled();
  });

  it("returns false when a claim call errors", async () => {
    const c = client({ claim_referral_xp: () => ({ data: null, error: { message: "boom" } }) });
    expect(await claimReferralXP("r1", c)).toBe(false);
  });

  it("explains each refusal in Arabic and English", () => {
    expect(referralErrorText("self_referral")).toContain("كودك انت");
    expect(referralErrorText("self_referral", true)).toContain("your own code");
    expect(referralErrorText("already_redeemed")).toContain("كود دعوة قبل كده");
    expect(referralErrorText("something_new")).toBeTruthy();
    expect(referralErrorText("something_new", true)).toBeTruthy();
  });
});
