// The four-screen tour that follows the first-run setup. It is per account, it
// is skippable at any point, and once it is finished or skipped it never comes
// back on its own (the full tour stays one tap away from Profile > Settings).
export function tourKey(owner) {
  if (!owner) throw Error("sign_in_required");
  return "gymak_first_tour_v1:" + owner;
}

export function tourDone(owner, storage = localStorage) {
  if (!owner) return true;
  try { return storage.getItem(tourKey(owner)) === "1"; } catch { return true; }
}

export function markTourDone(owner, storage = localStorage) {
  if (!owner) return false;
  try { storage.setItem(tourKey(owner), "1"); return true; } catch { return false; }
}
