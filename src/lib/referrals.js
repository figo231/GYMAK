import { supabase } from "./supabaseClient";

/* Referral codes: the server records the redemption, the client applies the XP
   locally (profiles.xp is last-write-wins on sync) and then claims it. */
export const REFERRAL_XP = 100;

export async function myReferralCode(client = supabase) {
  if (!client) throw new Error("offline");
  const { data, error } = await client.rpc("my_referral_code");
  if (error) throw error;
  return typeof data === "string" ? data : "";
}

export async function redeemReferral(code, client = supabase) {
  if (!client) throw new Error("offline");
  const clean = String(code || "").trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9]{6,20}$/.test(clean)) return { ok: false, error: "invalid_code" };
  const { data, error } = await client.rpc("redeem_referral", { p_code: clean });
  if (error) return { ok: false, error: String(error.message || "unknown").split("\n")[0] };
  return { ok: true, xp: Number(data?.xp_each) || REFERRAL_XP, id: data?.referral_id };
}

export async function pendingReferralXP(client = supabase) {
  if (!client) throw new Error("offline");
  const { data, error } = await client.rpc("my_pending_referral_xp");
  if (error) throw error;
  return { xp: Number(data?.xp) || 0, ids: Array.isArray(data?.ids) ? data.ids : [] };
}

export async function claimReferralXP(id, client = supabase) {
  if (!client) throw new Error("offline");
  const { data, error } = await client.rpc("claim_referral_xp", { p_referral: id });
  if (error) return false;
  return data === true;
}

// Collect every unclaimed reward: claim first, then add XP only for what the
// server confirmed, so a retry can never pay twice.
export async function collectReferralXP(store, client = supabase) {
  const { xp, ids } = await pendingReferralXP(client);
  if (!xp || !ids.length) return 0;
  let paid = 0;
  for (const id of ids) {
    const mine = await claimReferralXP(id, client);
    if (mine) paid += REFERRAL_XP;
  }
  if (paid > 0) store.addBonusXP(paid);
  return paid;
}

export function referralErrorText(code, en) {
  const ar = {
    invalid_code: "الكود مش صحيح. اكتب الكود زي ما هو، حروف وأرقام.",
    unknown_code: "مفيش حساب بالكود ده. راجع الكود مع صاحبك.",
    self_referral: "مش هينفع تستخدم كودك انت.",
    already_redeemed: "انت استخدمت كود دعوة قبل كده. كود واحد بس لكل حساب.",
    too_late: "الكود بيتفعّل في أول 30 يوم من إنشاء الحساب.",
    referral_limit: "صاحب الكود وصل للحد الأقصى من الدعوات.",
    offline: "محتاج نت عشان نراجع الكود.",
  };
  const eng = {
    invalid_code: "That code is not valid. Type it exactly, letters and numbers.",
    unknown_code: "No account has that code. Check it with your friend.",
    self_referral: "You cannot use your own code.",
    already_redeemed: "You have already used a referral code. One per account.",
    too_late: "A code works within the first 30 days of an account.",
    referral_limit: "That code's owner has reached the referral limit.",
    offline: "You need a connection to check the code.",
  };
  const key = Object.keys(ar).find((k) => String(code || "").includes(k)) || "unknown";
  return (en ? eng : ar)[key] || (en ? "That did not work. Try again." : "مش عارفين نكمل دلوقتي. جرّب تاني.");
}
