// Finishing an account deletion. The server copy is already gone when this
// runs, so this device's copy goes too and the user lands on the login screen.
import { tx } from "./i18n/tx";

export const DELETED_ROUTE = "/auth/login";

export async function finishAccountDeletion({ wipe, resetStore, signOut, signOutLocal, navigate }) {
  let wiped = true;
  try {
    await wipe();
    resetStore();
  } catch { wiped = false; }
  // The account no longer exists, so a failed server revoke must not leave a
  // live session on the phone: fall back to a device-only sign-out.
  let signedOut = false;
  try {
    const r = await signOut();
    signedOut = !r?.error;
  } catch { signedOut = false; }
  if (!signedOut) {
    try {
      const r = await signOutLocal();
      signedOut = !r?.error;
    } catch { signedOut = false; }
  }
  navigate(DELETED_ROUTE);
  return {
    ok: wiped,
    wiped,
    signedOut,
    reason: wiped ? undefined : "wipe",
    message: wiped ? undefined : tx("اتمسح حسابك، بس معرفناش نمسح بيانات الجهاز. امسح بيانات التطبيق من إعدادات الموبايل."),
  };
}
