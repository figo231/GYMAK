import { useEffect, useState } from "react";
import { verifyPin, clearPin } from "../lib/appLock";
import { clearLocalData } from "../lib/profileLogic";
import { resetForgottenPin } from "../lib/lockReset";
import Store from "../lib/store/gymakStore";
import { useAuth } from "../hooks/useAuth";
import { useConfirm } from "../hooks/useDialog";
import { tx, txf } from "../lib/i18n/tx";

export default function LockScreen({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const confirmAsync = useConfirm();
  const { signOut } = useAuth();

  useEffect(() => {
    if (pin.length !== 4 || busy) return;
    setBusy(true);
    verifyPin(pin).then((r) => {
      if (r.ok) { onUnlock(); return; }
      setMsg(r.waitMs ? txf(`حاول تاني بعد {0} ثانية`, [Math.ceil(r.waitMs / 1000)]) : tx("الرمز غلط"));
      setPin(""); setBusy(false);
    }).catch(() => {
      // A rejected verify (crypto unavailable) must not freeze the pad busy.
      setMsg(tx("حصل خطأ. جرّب تاني."));
      setPin(""); setBusy(false);
    });
  }, [pin]);

  async function forgot() {
    const ok = await confirmAsync({
      title: tx("هنمسح بيانات التطبيق من الجهاز ونشيل القفل ونعمل خروج من حسابك. بياناتك هترجع بس لما تسجل دخول بالإيميل وكلمة السر. متأكد؟"),
      danger: true, confirmLabel: tx("امسح واخرج"), cancelLabel: tx("إلغاء"),
    });
    if (!ok || busy) return;
    setBusy(true);
    try {
      // Wipe, sign out, then drop the PIN (see lib/lockReset): a forgotten PIN
      // must not leave the account data reachable on this device.
      const r = await resetForgottenPin({
        wipe: clearLocalData,
        clearPin,
        resetStore: () => Store.resetAllData(),
        signOut,
        signOutLocal: () => signOut({ scope: "local" }),
        navigate: (to) => window.location.assign(to),
      });
      // On success the page navigates away, so the pad stays busy.
      if (!r.ok) { setMsg(r.message); setBusy(false); }
    } catch {
      setMsg(tx("معرفناش نمسح البيانات. جرّب تاني."));
      setBusy(false);
    }
  }

  const press = (d) => { if (pin.length < 4 && !busy) { setMsg(""); setPin(pin + d); } };
  return (
    <div className="lock-screen" role="dialog" aria-label={tx("قفل التطبيق")}>
      <h2>GYMAK</h2>
      <p>{tx("اكتب الرمز لفتح التطبيق")}</p>
      <div className="lock-dots" aria-label={txf(`{0} من 4`, [pin.length])}>{[0, 1, 2, 3].map((i) => <span key={i} className={i < pin.length ? "on" : ""} />)}</div>
      <div className="lock-msg" role="alert">{msg}</div>
      <div className="lock-pad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button type="button" key={d} onClick={() => press(d)}>{d}</button>)}
        <span />
        <button type="button" onClick={() => press("0")}>0</button>
        <button type="button" aria-label={tx("مسح رقم")} onClick={() => setPin(pin.slice(0, -1))}>⌫</button>
      </div>
      <button type="button" className="lock-forgot" onClick={forgot}>{tx("نسيت الرمز؟")}</button>
    </div>
  );
}
