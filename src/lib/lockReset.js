// "Forgot PIN" recovery. The app lock is a convenience lock on data that is
// not encrypted, so recovering from a forgotten PIN has to remove this
// device's copy and end the session: the account data then comes back only
// after a fresh email + password sign-in.
import { tx } from "./i18n/tx";

export const LOCK_RESET_ROUTE = "/auth/login";

export async function resetForgottenPin({ wipe, clearPin, resetStore, signOut, signOutLocal, navigate }) {
  // Wipe first: if it fails nothing else changes and the lock stays as it was.
  try {
    await wipe();
  } catch {
    return { ok: false, reason: "wipe", message: tx("معرفناش نمسح البيانات. جرّب تاني.") };
  }
  let signedOut = false;
  try {
    const r = await signOut();
    signedOut = !r?.error;
  } catch { signedOut = false; }
  if (!signedOut) {
    // The server revoke can fail offline; dropping the session on this device
    // is what stops the data from coming back without a login.
    try {
      const r = await signOutLocal();
      signedOut = !r?.error;
    } catch { signedOut = false; }
  }
  if (!signedOut) {
    // Keep the PIN: the device copy is gone, and a retry finishes the sign-out.
    return { ok: false, reason: "signout", message: tx("مسحنا بيانات الجهاز بس معرفناش نعمل خروج من حسابك. جرّب تاني.") };
  }
  clearPin();
  resetStore();
  navigate(LOCK_RESET_ROUTE);
  return { ok: true, signedOut: true };
}
