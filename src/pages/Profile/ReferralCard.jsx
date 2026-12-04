import { useEffect, useState } from "react";
import Store from "../../lib/store/gymakStore";
import { tx, txf } from "../../lib/i18n/tx";
import { isEn } from "../../lib/i18n/lang";
import { shareText, APP_URL } from "../../lib/shareLink";
import * as referralApi from "../../lib/referrals";
import { referralErrorText, REFERRAL_XP } from "../../lib/referrals";
import "./referral.css";

export default function ReferralCard({ api }) {
  // The screenshot harness passes a fake api; the app uses the real RPCs.
  const { myReferralCode, redeemReferral, collectReferralXP } = api || referralApi;
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const c = await myReferralCode();
        if (alive && c) setCode(c);
      } catch { /* offline: only the redeem box stays, and it says why */ }
      try {
        const paid = await collectReferralXP(Store);
        if (alive && paid > 0) setMsg({ tone: "ok", text: txf("اتضاف لك {0} XP من الدعوات", [paid]) });
      } catch { /* nothing waiting */ }
    })();
    return () => { alive = false; };
  }, []);

  async function copy() {
    try { await navigator.clipboard.writeText(code.toUpperCase()); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    await shareText({
      title: "GYMAK",
      text: txf("سجل في GYMAK بكودي {0} وخد {1} XP", [code.toUpperCase(), REFERRAL_XP]),
      url: APP_URL,
    });
  }

  async function submit(e) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await redeemReferral(input);
      if (!r.ok) {
        setMsg({ tone: "bad", text: referralErrorText(r.error, isEn()) });
      } else {
        setInput("");
        let paid = 0;
        try { paid = await collectReferralXP(Store); } catch { paid = 0; }
        setMsg({ tone: "ok", text: paid > 0 ? txf("تم! اتضاف لك {0} XP", [paid]) : tx("تم تفعيل الكود") });
      }
    } catch {
      setMsg({ tone: "bad", text: referralErrorText("offline", isEn()) });
    } finally {
      setBusy(false);
    }
  }

  // Until the server returns a code (offline, or the referral service is not live
  // yet) there is nothing to offer, so the card stays out of the way instead of
  // promising XP it cannot pay.
  if (!code) return null;

  return (
    <div className="glass ref-card">
      <div className="ref-head">
        <span className="ref-title">{tx("اعزم صحابك، خدوا XP")}</span>
        <span className="ref-badge">{txf("+{0} XP", [REFERRAL_XP])}</span>
      </div>
      <p className="ref-sub">{tx("كل صاحب يسجل بكودك، انت وهو بتاخدوا XP.")}</p>

      {(
        <div className="ref-code-row">
          <code className="ref-code">{code.toUpperCase()}</code>
          <button type="button" className="ref-btn" onClick={copy}>{copied ? tx("اتنسخ ✓") : tx("نسخ")}</button>
          <button type="button" className="ref-btn ref-btn-solid" onClick={share}>{tx("مشاركة")}</button>
        </div>
      )}

      <form className="ref-redeem" onSubmit={submit}>
        <input
          className="ref-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={tx("عندك كود دعوة؟")}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          aria-label={tx("كود الدعوة")}
        />
        <button type="submit" className="ref-btn ref-btn-solid" disabled={!input.trim() || busy}>
          {busy ? tx("بيتحقق…") : tx("تفعيل")}
        </button>
      </form>

      {msg ? <div className={"ref-msg " + msg.tone}>{msg.text}</div> : null}
    </div>
  );
}
